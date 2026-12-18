from fastapi import APIRouter, Request, Depends, Security, Response, status, Cookie, UploadFile
from fastapi.responses import RedirectResponse
from sqlmodel import Session, select
from sqlalchemy.exc import IntegrityError
from database.session import get_session
from models import User, UserRole, AuthCode, AuthCodeType, AUTH_CODE_VALID_FOR, AUTH_CODE_MAX_TRIES, Notification, InviteCode, INVITE_CODE_VALID_FOR, LogEvent, LogName, LogStatus, LogCategory
from pwdlib import PasswordHash
from notifiers.email_notifier import EmailNotifier, get_email_notifier
from schemas.users import *
from schemas.common import Message
from auth.auth_handler import access_security, refresh_security
from fastapi_jwt import JwtAuthorizationCredentials
from settings import COOKIE_SECURE
import uuid
import pyotp
import asyncio
import math
from datetime import datetime, timezone, timedelta
import base64


router = APIRouter(
    prefix='/users',
    tags=['users'],
    responses={
        '200': {
            'model': Message,
            'description': 'Операция завершена успешно'
        },
        '400': {
            'model': Message,
            'description': 'Неверный запрос'
        },
        '401': {
            'model': Message,
            'description': 'Запрос не авториован(неправильно передан/не передан JWT токен)'
        },
        '422': {
            'description': 'JSON передан неправильно, см. ответ сервера'
        }
    }
)

pwd_context = PasswordHash.recommended()
MAX_AVATAR_SIZE = 5 * 1024 * 1024


def _detect_image_mime(data: bytes) -> str | None:
    if data.startswith(b'\xff\xd8\xff'):
        return 'image/jpeg'
    if data.startswith(b'\x89PNG\r\n\x1a\n'):
        return 'image/png'
    if len(data) >= 12 and data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'image/webp'
    return None


def _code_expires_at(code: AuthCode) -> datetime:
    created_at = code.created_at
    # SQLite и TIMESTAMP без часового пояса возвращают дату без tzinfo.
    # AuthCode.create_code_for_user сохраняет время в UTC.
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    return created_at + timedelta(minutes=AUTH_CODE_VALID_FOR)


def _code_id_response(code: AuthCode) -> CodeIdData:
    expires_at = _code_expires_at(code)
    remaining = (expires_at - datetime.now(timezone.utc)).total_seconds()
    return CodeIdData(code_id=code.id, expires_in=max(0, math.ceil(remaining)))


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        'refresh_token_cookie',
        path='/',
        secure=COOKIE_SECURE,
        httponly=True,
        samesite='lax',
    )

@router.post(
    '/register',
    summary='Зарегистрировать пользователя'
)
async def register_user(
    response: Response, register_data: RegisterData, 
    session: Session = Depends(get_session), 
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    user = session.exec(select(User).where(User.email == register_data.email)).first()
    if user is not None and (
        user.email_verified or user.role != UserRole.guest
    ):
        response.status_code = status.HTTP_400_BAD_REQUEST
        return Message(msg='Пользователь уже зарегистрирован')

    password_hash = pwd_context.hash(register_data.password)
    if user is None:
        user = User(
            last_name=register_data.last_name,
            first_name=register_data.first_name,
            patronymic=register_data.patronymic,
            email=register_data.email,
            password_hash=password_hash
        )
    else:
        # Повторная регистрация до подтверждения почты: обновляем данные,
        # а создание нового кода аннулирует предыдущий.
        user.last_name = register_data.last_name
        user.first_name = register_data.first_name
        user.patronymic = register_data.patronymic
        user.password_hash = password_hash

    session.add(user)
    try:
        code = await AuthCode.create_code_for_user(session, user.id, AuthCodeType.auth)
    except IntegrityError:
        session.rollback()
        response.status_code = status.HTTP_400_BAD_REQUEST
        return Message(msg='Пользователь уже зарегистрирован')

    asyncio.create_task(notifier.notify_code(register_data.email, 'Регистрация', str(code.code_otp), str(AUTH_CODE_VALID_FOR)))

    return _code_id_response(code)

@router.post(
    '/check_code',
    summary='Проверить 2FA-код'
)
async def check_code(
    response: Response,
    code_data: CodeData,
    session: Session = Depends(get_session),
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    q = select(AuthCode).where(AuthCode.id == code_data.code_id) #.where(AuthCode.code_otp == code_data.code_otp)
    code = session.exec(q).first()
    if code is None:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Код больше не действует. Запросите новый код.')

    if datetime.now(timezone.utc) >= _code_expires_at(code):
        session.delete(code)
        session.commit()
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Срок действия кода истёк')

    if code.code_otp != code_data.code_otp:
        code.tries += 1
        if code.tries >= AUTH_CODE_MAX_TRIES:
            session.delete(code)
            session.commit()
            response.status_code = status.HTTP_429_TOO_MANY_REQUESTS
            return Message(msg='Неверный код. Попытки исчерпаны.')
        
        session.add(code)
        session.commit()
        response.status_code = status.HTTP_400_BAD_REQUEST
        return Message(msg='Неверный код')

    q = select(User).where(User.id == code.user_id)
    user = session.exec(q).first()
    if user is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Пользователь не найден')

    if code.auth_code_type == AuthCodeType.auth:
        user.email_verified = True
        session.add(user)
        session.delete(code)
        session.commit()

        subject = {
            'id': str(user.id),
            'email': user.email,
            'credential_updates': user.credential_updates
        }
        access_token = access_security.create_access_token(subject=subject)
        refresh_token = refresh_security.create_refresh_token(subject=subject)
        response.set_cookie(
            key='refresh_token_cookie',
            value=refresh_token,
            httponly=True,
            samesite='lax',
            secure=COOKIE_SECURE,
            path='/'
        )
        return TokenData(
            access_token=access_token
        )
    elif code.auth_code_type == AuthCodeType.email_change:
        new_email = code.new_data.get('email')
        stage = code.new_data.get('stage', 'current')

        if not isinstance(new_email, str) or not new_email:
            session.delete(code)
            session.commit()
            response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
            return Message(msg='Некорректные данные смены почты')

        q = select(User).where(User.email == new_email)
        existing_user = session.exec(q).first()
        if existing_user is not None and existing_user.id != user.id:
            session.delete(code)
            session.commit()
            response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
            return Message(msg='Почта уже используется')

        if stage != 'new':
            # Первый шаг: старая почта подтверждена, отправляем код на новую.
            next_code = await AuthCode.create_code_for_user(
                session,
                user.id,
                AuthCodeType.email_change,
                {'email': new_email, 'stage': 'new'}
            )
            asyncio.create_task(notifier.notify_code(
                new_email,
                'Подтверждение новой почты',
                str(next_code.code_otp),
                str(AUTH_CODE_VALID_FOR)
            ))
            return _code_id_response(next_code)

        user.email = new_email
        user.email_verified = True
        user.credential_updates += 1
        session.add(user)
        session.delete(code)

        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
            return Message(msg='Почта уже используется')

        _clear_refresh_cookie(response)
        return Message(msg='Данные сохранены')
    elif code.auth_code_type == AuthCodeType.password_change:
        user.password_hash = code.new_data['password']
        user.credential_updates += 1
        session.add(user)
        session.delete(code)
        session.commit()
        _clear_refresh_cookie(response)
        return Message(msg='Данные сохранены')
    response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    return Message(msg='Действие не может быть выполнено')

@router.post(
    '/change_email',
    summary='Изменить почту'
)
async def change_email(
    response: Response, 
    change_email_data: ChangeEmailData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security),
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Пользователь не найден')
    
    if change_email_data.new_email == user.email:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Новая почта совпадает с текущей')

    q = select(User).where(User.email == change_email_data.new_email)
    existing_user = session.exec(q).first()
    if existing_user is not None:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Почта уже используется')

    code = await AuthCode.create_code_for_user(
        session, 
        user.id, 
        AuthCodeType.email_change, 
        { 'email': change_email_data.new_email, 'stage': 'current' }
    )

    asyncio.create_task(notifier.notify_code(user.email, 'Изменение почты', str(code.code_otp), AUTH_CODE_VALID_FOR))

    return _code_id_response(code)

@router.post(
    '/change_password',
    summary='Изменить пароль'
)
async def change_password(
    response: Response, 
    change_password_data: ChangePasswordData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security),
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        return Message(msg='Пользователь не найден')

    if not pwd_context.verify(change_password_data.current_password, user.password_hash):
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Введен неверный пароль')

    code = await AuthCode.create_code_for_user(
        session, 
        user.id, 
        AuthCodeType.password_change, 
        { 'password': pwd_context.hash(change_password_data.new_password) }
    )
    asyncio.create_task(notifier.notify_code(user.email, 'Изменение пароля', str(code.code_otp), AUTH_CODE_VALID_FOR))

    return _code_id_response(code)

@router.post(
    '/change_name',
    summary='Изменить ФИО'
)
async def change_name(
    response: Response, 
    change_name_data: ChangeNameData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security),
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        return Message(msg='Пользователь не найден')

    if change_name_data.first_name is not None:
        user.first_name = change_name_data.first_name
    if change_name_data.last_name is not None:
        user.last_name = change_name_data.last_name
    if change_name_data.patronymic is not None:
        user.patronymic = change_name_data.patronymic or None

    session.add(user)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/change_avatar',
    summary='Изменить аватар'
)
async def change_avatar(
    response: Response, 
    avatar: UploadFile,
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        return Message(msg='Пользователь не найден')

    if avatar.size is not None and avatar.size > MAX_AVATAR_SIZE:
        response.status_code = status.HTTP_413_CONTENT_TOO_LARGE
        return Message(msg='Файл слишком большой. Максимальный размер — 5 МБ')

    avatar_data = await avatar.read()

    if len(avatar_data) > MAX_AVATAR_SIZE:
        response.status_code = status.HTTP_413_CONTENT_TOO_LARGE
        return Message(msg='Файл слишком большой. Максимальный размер — 5 МБ')

    if _detect_image_mime(avatar_data) is None:
        response.status_code = status.HTTP_400_BAD_REQUEST
        return Message(msg='Недопустимый формат изображения')

    user.avatar = avatar_data
    session.add(user)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/refresh',
    summary='Обновления JWT токена'
)
async def refresh_token(
    response: Response,
    session: Session = Depends(get_session),
    credentials: JwtAuthorizationCredentials = Security(refresh_security),
):
    token_subject = credentials.subject
    user_id = token_subject.get('id')

    user = (
        session.exec(select(User).where(User.id == user_id)).first()
        if user_id
        else None
    )

    if (
        user is None
        or token_subject.get('email') != user.email
        or token_subject.get('credential_updates') != user.credential_updates
    ):
        _clear_refresh_cookie(response)
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Сессия устарела. Войдите заново.')

    subject = {
        'id': str(user.id),
        'email': user.email,
        'credential_updates': user.credential_updates,
    }
    access_token = access_security.create_access_token(subject=subject)
    refresh_token = refresh_security.create_refresh_token(
        subject=subject,
        expires_delta=timedelta(days=2),
    )
    response.set_cookie(
        key='refresh_token_cookie',
        value=refresh_token,
        httponly=True,
        samesite='lax',
        secure=COOKIE_SECURE,
        path='/'
    )
    return TokenData(
        access_token=access_token
    )


@router.post(
    '/logout',
    summary='Выход из системы'
)
async def logout(request: Request, response: Response):
    # Без refresh-cookie запрос считается CSRF-попыткой и ничего не удаляет.
    if request.cookies.get('refresh_token_cookie'):
        _clear_refresh_cookie(response)
    return Message(msg='Выход выполнен')


@router.post(
    '/login',
    summary='Аутентификация'
)
async def login_user(login_data: LoginData, session: Session = Depends(get_session), notifier: EmailNotifier = Depends(get_email_notifier)):
    q = select(User).where(User.email == login_data.email)
    user = session.exec(q).first()
    if user is None:
        return Message(msg='Неверный email или пароль')

    if not pwd_context.verify(login_data.password, user.password_hash):
        return Message(msg='Неверный email или пароль')
    
    code = await AuthCode.create_code_for_user(session, user.id, AuthCodeType.auth)
    asyncio.create_task(notifier.notify_code(login_data.email, 'Вход', str(code.code_otp), AUTH_CODE_VALID_FOR))

    return _code_id_response(code)

@router.get(
    '/me',
    summary='Получить информацию о текущем пользователе'
)
async def me(response: Response, session: Session = Depends(get_session), credentials: JwtAuthorizationCredentials = Security(access_security)):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        return Message(msg='Пользователь не найден')

    user_tmp = dict(user)
    user_tmp['avatar'] = base64.b64encode(user_tmp['avatar']).decode() if user_tmp['avatar'] is not None else None
    return UserData(**user_tmp) 

@router.post(
    '/notifications',
    summary='Получить уведомления'
)
async def notifications(
    response: Response, 
    notifications_get_data: NotificationsGetData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    user_id = uuid.UUID(credentials['id'])
    q = (select(Notification)
        .where(Notification.user_id == user_id)
        .offset(notifications_get_data.offset)
        .limit(notifications_get_data.limit))
    result = session.exec(q).all()
    if result is None:
        return []

    q = (select(Notification)
        .where(Notification.user_id == user_id))
    all_notifications = session.exec(q).all()

    result = NotificationsGetResult(
        result=len(all_notifications),
        unread_count=len(list(filter(lambda x: not x.read, all_notifications))),
        data=list(map(dict, result))
    )

    return result

@router.post(
    '/read_notification',
    summary='Прочитать уведомление'
)
async def read_notification(
    response: Response, 
    read_notification_data: ReadNotificationData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    
    user_id = uuid.UUID(credentials['id'])
    q = (select(Notification)
        .where(Notification.id == read_notification_data.id)
        .where(Notification.user_id == user_id))
    notification = session.exec(q).first()
    if notification is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Уведомление не найдено')
    
    notification.read = True
    session.add(notification)
    session.commit()

    return Message(msg='Уведомление прочитано')

@router.post(
    '/accept_invite',
    summary='Принять приглашение'
)
async def accept_invite(
    response: Response,
    accept_invite_data: AcceptInviteData,
    session: Session = Depends(get_session), 
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    q = select(InviteCode).where(InviteCode.id == accept_invite_data.code)
    code = session.exec(q).first()
    if code is None:
        response.status_code = 404
        return Message(msg='Ссылка недействительна или срок её действия истек')
    
    now = datetime.now(timezone.utc)
    if (now - code.created_at) >= timedelta(hours=INVITE_CODE_VALID_FOR):
        session.delete(code)
        session.commit()
        response.status_code = 404
        return Message(msg='Ссылка недействительна или срок её действия истек')

    invite_id = code.id
    invite_email = code.email
    invite_role = code.role
    parent_event = session.exec(
        select(LogEvent)
        .where(LogEvent.correlation_id == invite_id)
        .where(LogEvent.name == LogName.invite_created)
        .order_by(LogEvent.created_at.desc())
    ).first()

    user = User(
        last_name=accept_invite_data.last_name, 
        first_name=accept_invite_data.first_name,
        patronymic=accept_invite_data.patronymic,
        role=code.role,
        email=code.email,
        email_verified=True,
        password_hash=pwd_context.hash(accept_invite_data.password)
    )

    subject = {
        'id': str(user.id),
        'email': user.email,
        'credential_updates': user.credential_updates
    }
    access_token = access_security.create_access_token(subject=subject)
    refresh_token = refresh_security.create_refresh_token(subject=subject)

    session.add(user)
    session.delete(code)
    session.commit()
    await LogEvent.create_log_event(
        session,
        user.id,
        LogName.invite_accepted,
        LogStatus.successful,
        LogCategory.invites,
        correlation_id=invite_id,
        parent_event_id=parent_event.id if parent_event is not None else None,
        entity_type='invite',
        entity_id=invite_id,
        payload={
            'email': invite_email,
            'role': invite_role.value,
            'user_id': str(user.id),
        },
    )

    response.set_cookie(
        key='refresh_token_cookie',
        value=refresh_token,
        httponly=True,
        samesite='lax',
        secure=COOKIE_SECURE,
        path='/'
    )
    return TokenData(
        access_token=access_token
    )
