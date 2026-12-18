from fastapi import APIRouter, Request, Depends, Security, Response, status, Cookie, UploadFile
from sqlmodel import Session, select, func, or_, column
from database.session import get_session
from models import User, UserRole, Card, CardCategory, LogEvent, LogName, LogStatus, LogCategory, InviteCode, INVITE_CODE_VALID_FOR
from notifiers.email_notifier import EmailNotifier, BaseNotifier, get_email_notifier
from schemas.admin import *
from schemas.common import Message
from auth.auth_handler import access_security, refresh_security
from fastapi_jwt import JwtAuthorizationCredentials
from datetime import timedelta
from decouple import config
import uuid
import pyotp
import asyncio
from datetime import datetime, timezone, timedelta
import base64


router = APIRouter(
    prefix='/admin',
    tags=['admin'],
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

def try_get_user_if_admin(session: Session, credentials: JwtAuthorizationCredentials) -> None | User:
    if not credentials:
        return None
    
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        return None

    if user.role != UserRole.admin:
        return None
    
    return user

@router.post(
    '/create_category',
    summary='Создать категорию'
)
async def create_category(
    response: Response, 
    create_category_data: CreateCategoryData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    category = CardCategory(name=create_category_data.name)
    session.add(category)
    session.commit()

    return CreateCategoryResult(id=category.id)

@router.post(
    '/edit_category',
    summary='Редактировать категорию'
)
async def edit_category(
    response: Response, 
    edit_category_data: EditCategoryData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(CardCategory).where(CardCategory.id == edit_category_data.id)
    category = session.exec(q).first()
    if category is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Категория не найдена')

    category.name = edit_category_data.name
    session.add(category)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/delete_category',
    summary='Удалить категорию'
)
async def delete_category(
    response: Response, 
    delete_category_data: DeleteCategoryData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(CardCategory).where(CardCategory.id == delete_category_data.id)
    category = session.exec(q).first()
    if category is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Категория не найдена')

    session.delete(category)
    session.commit()

    return Message(msg='Данные сохранены')


@router.post(
    '/get_users',
    summary='Получить список пользователей'
)
async def get_users(
    response: Response, 
    get_users_data: GetUsersData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(User)
    if get_users_data.role is not None:
        q = q.where(User.role == get_users_data.role)
    if get_users_data.query is not None:
        q = q.where(
            or_(
                column('first_name').ilike(f'%{get_users_data.query}%'),
                column('last_name').ilike(f'%{get_users_data.query}%'),
                column('patronymic').ilike(f'%{get_users_data.query}%'),
                column('email').ilike(f'%{get_users_data.query}%')
            )
        )
    if get_users_data.created_from is not None:
        q = q.where(User.created_at >= get_users_data.created_from)
    if get_users_data.created_to is not None:
        q = q.where(User.created_at < get_users_data.created_to)

    count = session.exec(
        select(func.count()).select_from(q.subquery())
    ).one()
    q = q.offset(get_users_data.offset).limit(get_users_data.limit)
    users = session.exec(q).all()
    
    result = []
    for q_user in users:
        result.append(GetUsersResult(
            id=q_user.id,
            first_name=q_user.first_name,
            last_name=q_user.last_name,
            patronymic=q_user.patronymic,
            email=q_user.email,
            role=q_user.role,
            email_verified=q_user.email_verified,
            avatar=base64.b64encode(q_user.avatar).decode() if q_user.avatar is not None else None,
            created_at=q_user.created_at
        ))
    return GetUsersResultWithCount(count=count, result=result)

@router.post(
    '/update_user',
    summary='Обновить роль пользователя'
)
async def update_user(
    response: Response, 
    update_user_data: UpdateUserData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(User).where(User.id == update_user_data.id)
    target_user = session.exec(q).first()
    if target_user is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Пользователь не найден')
    
    target_user.role = update_user_data.role
    session.add(target_user)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/update_users',
    summary='Обновить несколько пользователей'
)
async def update_users(
    response: Response, 
    update_users_data: UpdateUsersData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    update_map = {}
    for user in update_users_data.update_info:
        update_map[user.id] = user.role

    q = select(User).where(column('id').in_(update_map.keys()))
    users = session.exec(q).all()

    for user in users:
        user.role = update_map[user.id]
    
    session.add_all(users)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/delete_user',
    summary='Удалить пользователя'
)
async def delete_user(
    response: Response, 
    delete_user_data: DeleteUserData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(User).where(User.id == delete_user_data.id)
    target_user = session.exec(q).first()
    if target_user is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Пользователь не найден')
    
    session.delete(target_user)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/delete_users',
    summary='Удалить пользователей'
)
async def delete_user(
    response: Response, 
    delete_users_data: DeleteUsersData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(User).where(column('id').in_(delete_users_data.ids))
    target_users = session.exec(q).all()

    session.delete_all(target_users)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/update_card',
    summary='Обновить карточку'
)
async def update_card(
    response: Response, 
    update_card_data: UpdateCardData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')

    q = select(Card).where(Card.id == update_card_data.id)
    card = session.exec(q).first()
    if card is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Карточка не найдена')
    
    if update_card_data.title is not None:
        card.title = update_card_data.title
    if update_card_data.category_id is not None:
        q = select(CardCategory).where(CardCategory.id == update_card_data.category_id)
        category = session.exec(q).first()
        if category is None:
            response.status_code = status.HTTP_404_NOT_FOUND
            return Message(msg='Категория не найдена')
        card.category_id = update_card_data.category_id
    if update_card_data.status is not None:
        card.status = update_card_data.status

    session.add(card)
    session.commit()

    return Message(msg='Данные сохранены')

@router.post(
    '/get_event_logs',
    summary='Получить журнал событий'
)
async def get_event_logs(
    response: Response, 
    get_event_logs_data: GetEventLogsData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')
    
    q = select(LogEvent)

    if get_event_logs_data.created_from is not None:
        q = q.where(LogEvent.created_at >= get_event_logs_data.created_from)
    if get_event_logs_data.created_to is not None:
        q = q.where(LogEvent.created_at < get_event_logs_data.created_to)
    if get_event_logs_data.name is not None:
        q = q.where(LogEvent.name == get_event_logs_data.name)
    if get_event_logs_data.status is not None:
        q = q.where(LogEvent.status == get_event_logs_data.status)
    if get_event_logs_data.category is not None:
        q = q.where(LogEvent.category == get_event_logs_data.category)
    if get_event_logs_data.event_id is not None:
        q = q.where(LogEvent.id == get_event_logs_data.event_id)
    if get_event_logs_data.correlation_id is not None:
        q = q.where(LogEvent.correlation_id == get_event_logs_data.correlation_id)
    if get_event_logs_data.entity_type is not None:
        q = q.where(LogEvent.entity_type == get_event_logs_data.entity_type)
    if get_event_logs_data.entity_id is not None:
        q = q.where(LogEvent.entity_id == get_event_logs_data.entity_id)
    if get_event_logs_data.query is not None and get_event_logs_data.query.strip():
        search = get_event_logs_data.query.strip()
        user_ids = select(User.id).where(or_(
            User.email.ilike(f'%{search}%'),
            User.first_name.ilike(f'%{search}%'),
            User.last_name.ilike(f'%{search}%'),
            User.patronymic.ilike(f'%{search}%'),
        ))
        query_conditions = [column('user_id').in_(user_ids)]
        try:
            parsed_event_id = uuid.UUID(search)
        except ValueError:
            parsed_event_id = None
        if parsed_event_id is not None:
            query_conditions.append(LogEvent.id == parsed_event_id)
        q = q.where(or_(*query_conditions))

    count = session.exec(
        select(func.count()).select_from(q.subquery())
    ).one()

    q = q.offset(get_event_logs_data.offset).limit(get_event_logs_data.limit)
    events = session.exec(q).all()

    result = []
    for event in events:
        q = select(User).where(User.id == event.user_id)
        event_user = session.exec(q).first()
        if not event_user:
            continue
        result.append(GetEventLogsResult(
            id=event.id,
            user=EventUserInfo(
                id=event_user.id,
                first_name=event_user.first_name,
                last_name=event_user.last_name,
                patronymic=event_user.patronymic,
                email=event_user.email,
                role=event_user.role,
                email_verified=event_user.email_verified,
                avatar=base64.b64encode(event_user.avatar).decode() if event_user.avatar is not None else None,
                created_at=event_user.created_at,
            ),
            name=event.name,
            status=event.status,
            category=event.category,
            created_at=event.created_at,
            correlation_id=event.correlation_id,
            parent_event_id=event.parent_event_id,
            entity_type=event.entity_type,
            entity_id=event.entity_id,
            payload=event.payload,
        ))

    return GetEventLogsResultWithCount(count=count, result=result)

@router.post(
    '/invite_user',
    summary='Пригласить пользователя'
)
async def invite_user(
    response: Response, 
    invite_user_data: InviteUserData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security),
    notifier: EmailNotifier = Depends(get_email_notifier)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')
    
    q = select(User).where(User.email == invite_user_data.email)
    target_user = session.exec(q).first()
    if target_user is not None:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Пользователь уже зарегистрирован')

    q = select(InviteCode).where(InviteCode.email == invite_user_data.email)
    invites = session.exec(q).all()
    session.delete_all(invites)
    session.commit()

    code = InviteCode(
        email=invite_user_data.email,
        role=invite_user_data.role
    )

    await notifier.notify_invite(
        invite_user_data.email, 
        'Вы приглашены в систему "База Стандартов и Лучших Практик"',
        str(code.id),
        INVITE_CODE_VALID_FOR
    )
    session.add(code)
    session.commit()
    await LogEvent.create_log_event(
        session,
        user.id,
        LogName.invite_created,
        LogStatus.successful,
        LogCategory.invites,
        correlation_id=code.id,
        entity_type='invite',
        entity_id=code.id,
        payload={
            'email': code.email,
            'role': code.role.value,
        },
    )

    return Message(msg='Приглашение отправлено')

@router.post(
    '/get_invites',
    summary='Получить список отправленных приглашений'
)
async def get_invites(
    response: Response, 
    get_invites_data: GetInvitesData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')
    
    q = select(InviteCode)

    if get_invites_data.created_from is not None:
        q = q.where(InviteCode.created_at >= get_invites_data.created_from)
    if get_invites_data.created_to is not None:
        q = q.where(InviteCode.created_at < get_invites_data.created_to)
    if get_invites_data.email is not None:
        q = q.where(InviteCode.email == get_invites_data.email)
    if get_invites_data.role is not None:
        q = q.where(InviteCode.role == get_invites_data.role)

    count = session.exec(
        select(func.count()).select_from(q.subquery())
    ).one()

    q = q.offset(get_invites_data.offset).limit(get_invites_data.limit)
    invites = session.exec(q).all()

    result = []
    for invite in invites:
        result.append(GetInvitesResult(
            created_at=invite.created_at,
            email=invite.email,
            role=invite.role
        ))

    return GetInvitesResultWithCount(count=count, result=result)

@router.post(
    '/revoke_invite',
    summary='Отозвать приглашение'
)
async def revoke_invite(
    response: Response, 
    revoke_invite_data: RevokeInviteData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = try_get_user_if_admin(session, credentials)
    if not user:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Доступ запрещен')
    
    q = select(InviteCode).where(InviteCode.email == revoke_invite_data.email)
    invites = session.exec(q).all()
    invite_id = invites[0].id if invites else None
    session.delete_all(invites)
    session.commit()
    if invite_id is not None:
        await LogEvent.create_log_event(
            session,
            user.id,
            LogName.invite_revoked,
            LogStatus.successful,
            LogCategory.invites,
            correlation_id=invite_id,
            entity_type='invite',
            entity_id=invite_id,
            payload={
                'email': revoke_invite_data.email,
            },
        )

    return Message(msg='Приглашение отозвано')