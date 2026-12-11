from fastapi import APIRouter, Request, Depends, Security, Response, status, UploadFile, Form, File
from sqlmodel import Session, select, column, or_, and_, func
from database.session import get_session
from models import User, AuthCode, UserRole, Card, CardCategory, CardStatus, CardVisibility, LogEvent, LogName, LogStatus, LogCategory
from notifiers.email_notifier import EmailNotifier, get_email_notifier
from schemas.cards import *
from schemas.common import Message
from auth.auth_handler import access_security, refresh_security
from fastapi_jwt import JwtAuthorizationCredentials
from datetime import timedelta, datetime, timezone
from decouple import config
from typing import Optional, Annotated
from pydantic import WithJsonSchema
import uuid
import asyncio
import base64
import json
from urllib.parse import quote


router = APIRouter(
    prefix='/cards',
    tags=['cards'],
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


def _get_user(credentials, session: Session, response: Response):
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return None, Message(msg='Не передан JWT токен или JWT токен неверный')
    user_id = uuid.UUID(credentials['id'])
    user = session.exec(select(User).where(User.id == user_id)).first()
    if user is None:
        response.status_code = status.HTTP_403_FORBIDDEN
        return None, Message(msg='Пользователь не найден')
    return user, None


def _visible_cards_query(user: Optional[User]):
    if user is None:
        return select(Card).where(and_(
            Card.visibility == CardVisibility.public,
            Card.status == CardStatus.published,
        ))

    if user.role == UserRole.author:
        return select(Card).where(and_(
            or_(
                Card.visibility == CardVisibility.public,
                Card.visibility == CardVisibility.protected,
                and_(Card.visibility == CardVisibility.private, Card.author_id == user.id),
            ),
            or_(
                Card.status == CardStatus.published,
                Card.author_id == user.id,
            ),
        ))
    if user.role == UserRole.admin:
        return select(Card)
    if user.role == UserRole.auth_guest:
        return select(Card).where(and_(
            or_(
                Card.visibility == CardVisibility.public,
                Card.visibility == CardVisibility.protected,
            ),
            Card.status == CardStatus.published,
        ))

    return select(Card).where(and_(
        Card.visibility == CardVisibility.public,
        Card.status == CardStatus.published,
    ))


def _apply_card_filters(q, filters: CardFilterData):
    if filters.created_from is not None:
        q = q.where(Card.created_at >= filters.created_from)
    if filters.created_to is not None:
        q = q.where(Card.created_at < filters.created_to)
    if filters.title is not None:
        q = q.where(column('title').ilike(f'%{filters.title}%'))
    if filters.author_ids is not None:
        q = q.where(column('author_id').in_(filters.author_ids))
    if filters.statuses is not None:
        q = q.where(column('status').in_(filters.statuses))
    if filters.categories is not None:
        q = q.where(column('category_id').in_(filters.categories))
    if filters.visibilities is not None:
        q = q.where(column('visibility').in_(filters.visibilities))
    return q


def _select_cards(user: Optional[User], filters: CardExportMultipleData, session: Session):
    ids = filters.ids
    if ids is not None and len(ids) == 0:
        return []

    q = _apply_card_filters(_visible_cards_query(user), filters)
    if ids is not None:
        q = q.where(column('id').in_(ids))
    if filters.excluded_ids:
        q = q.where(~column('id').in_(filters.excluded_ids))

    cards = session.exec(q).all()
    if ids is not None:
        by_id = {card.id: card for card in cards}
        cards = [by_id[card_id] for card_id in ids if card_id in by_id]
    return cards


def _card_to_result(card: Card, session: Session):
    category = session.exec(
        select(CardCategory).where(CardCategory.id == card.category_id)
    ).first()
    if category is None:
        return None

    author = session.exec(select(User).where(User.id == card.author_id)).first()
    if author is not None:
        author_info = AuthorInfo(**dict(author))
    else:
        author_info = AuthorInfo(
            id=card.author_id,
            first_name='Неизвестно',
            last_name='Неизвестно',
            patronymic='Неизвестно'
        )

    return CardGetResult(
        id=card.id,
        title=card.title,
        industry=card.industry,
        pilot_stream=card.pilot_stream,
        results=[
            ResultInfo(
                title=card.result_title_1,
                before=card.result_old_1,
                after=card.result_new_1,
                is_positive=card.is_positive_result_1,
            ),
            ResultInfo(
                title=card.result_title_2,
                before=card.result_old_2,
                after=card.result_new_2,
                is_positive=card.is_positive_result_2,
            ),
            ResultInfo(
                title=card.result_title_3,
                before=card.result_old_3,
                after=card.result_new_3,
                is_positive=card.is_positive_result_3,
            )
        ],
        activities=card.activities,
        photo=base64.b64encode(card.photo).decode() if card.photo is not None else None,
        category=CategoryInfo(**dict(category)),
        author=author_info,
        status=card.status,
        visibility=card.visibility,
        created_at=card.created_at
    )


def _import_error(file_name: str, msg: str) -> CardImportFileError:
    return CardImportFileError(file_name=file_name, msg=msg)

@router.post(
    '/create',
    summary='Создать карточку'
)
async def create(
    response: Response,
    photo: Optional[UploadFile] = None,
    data: str = Form(default=None),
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
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Пользователь не найден')

    if user.role not in [UserRole.author, UserRole.admin]:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Недостаточно прав')

    try:
        card_create_data = CardCreateData.model_validate_json(data)
    except Exception as e:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Данные указаны неверно')
    
    photo_data = await photo.read() if photo is not None else None
    card = Card(
        title=card_create_data.title,
        industry=card_create_data.industry,
        pilot_stream=card_create_data.pilot_stream,
        result_title_1=card_create_data.results[0].title,
        is_positive_result_1=card_create_data.results[0].is_positive,
        result_old_1=card_create_data.results[0].before,
        result_new_1=card_create_data.results[0].after,
        result_title_2=card_create_data.results[1].title,
        is_positive_result_2=card_create_data.results[1].is_positive,
        result_old_2=card_create_data.results[1].before,
        result_new_2=card_create_data.results[1].after,
        result_title_3=card_create_data.results[2].title,
        is_positive_result_3=card_create_data.results[2].is_positive,
        result_old_3=card_create_data.results[2].before,
        result_new_3=card_create_data.results[2].after,
        activities=card_create_data.activities,
        photo=photo_data,
        category_id=card_create_data.category_id,
        author_id=user.id,
        status=CardStatus.review,
        visibility=card_create_data.visibility,
        created_at=datetime.now(timezone.utc),
    )
    session.add(card)
    session.commit()
    await LogEvent.create_log_event(
        session,
        user.id,
        LogName.card_created,
        LogStatus.successful,
        LogCategory.cards
    )

    return Message(msg='Данные сохранены')

@router.post(
    '/get_cards',
    summary='Получить карточки'
)
async def get_cards(
    response: Response,
    card_get_data: CardGetData,
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user = None
    if credentials is not None:
        user_id = uuid.UUID(credentials['id'])
        user_q = select(User).where(User.id == user_id)
        user = session.exec(user_q).first()
        if user is None:
            response.status_code = status.HTTP_403_FORBIDDEN
            return Message(msg='Пользователь не найден')

    q = _apply_card_filters(_visible_cards_query(user), card_get_data)

    count = session.exec(
        select(func.count()).select_from(q.subquery())
    ).one()

    q = q.offset(card_get_data.offset).limit(card_get_data.limit)
    cards = session.exec(q).all()

    result = []
    for card in cards:
        card_result = _card_to_result(card, session)
        if card_result is not None:
            result.append(card_result)

    return CardGetResultWithCount(count=count, result=result)

@router.post(
    '/export',
    summary='Экспортировать карточку как слайд'
)
async def export(   
    response: Response,
    card_export_data: CardExportData,
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user, error = _get_user(credentials, session, response)
    if error is not None:
        return error

    card = session.exec(
        _visible_cards_query(user).where(Card.id == card_export_data.id)
    ).first()
    if card is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Карточка не найдена')

    result = await card.to_pptx()
    return Response(
        content=result,
        media_type='application/vnd.openxmlformats-officedocument.presentationml.presentation',
        headers={
            'Content-Disposition': f"attachment; filename*=UTF-8''{quote(card.title)}.pptx"
        }
    )

@router.post(
    '/export_preview',
    summary='Предпросмотр экспорта карточек'
)
async def export_preview(
    response: Response,
    card_export_multiple_data: CardExportMultipleData,
    session: Session = Depends(get_session),
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user, error = _get_user(credentials, session, response)
    if error is not None:
        return error

    cards = _select_cards(user, card_export_multiple_data, session)
    result = [
        card_result
        for card in cards
        if (card_result := _card_to_result(card, session)) is not None
    ]

    return CardGetResultWithCount(count=len(result), result=result)

@router.post(
    '/export_multiple',
    summary='Экспортировать несколько карточек'
)
async def export_multiple(
    response: Response,
    card_export_multiple_data: CardExportMultipleData,
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user, error = _get_user(credentials, session, response)
    if error is not None:
        return error

    cards = _select_cards(user, card_export_multiple_data, session)
    if len(cards) == 0:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Карточки не найдены')
    
    result = await Card.merge_to_pptx(cards)
    return Response(
        content=result,
        media_type='application/vnd.openxmlformats-officedocument.presentationml.presentation',
        headers={
            'Content-Disposition': "attachment; filename*=UTF-8''standarty-i-praktiki.pptx"
        }
    )

@router.post(
    '/import',
    summary='Импортировать карточку как слайд'
)
async def import_card(
    response: Response,
    category_id: uuid.UUID,
    visibility: CardVisibility,
    file: Optional[UploadFile] = None,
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
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Пользователь не найден')

    if user.role not in [UserRole.author, UserRole.admin]:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Недостаточно прав')
    
    file_data = await file.read()
    card = await Card.from_pptx(user.id, file_data, category_id, visibility)
    if card is None:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Не удалось обработать презентацию')

    session.add(card)
    session.commit()

    return CardImportResult(id=card.id)

@router.post(
    '/import_preview',
    summary='Предпросмотр импорта карточек'
)
async def import_preview(
    response: Response,
    files: list[UploadFile] = File(...),
    session: Session = Depends(get_session),
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user, error = _get_user(credentials, session, response)
    if error is not None:
        return error

    if user.role not in [UserRole.author, UserRole.admin]:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Недостаточно прав')

    items = []
    errors = []
    for file_index, upload in enumerate(files):
        file_name = upload.filename or 'presentation.pptx'
        try:
            file_data = await upload.read()
            parsed = await Card.parse_pptx_slides(
                user.id,
                file_data,
                uuid.uuid4(),
                CardVisibility.private,
            )
        except Exception:
            errors.append(_import_error(file_name, 'Не удалось прочитать презентацию'))
            continue

        if len(parsed) == 0:
            errors.append(_import_error(file_name, 'Слайды с карточками не найдены'))
            continue

        for slide_index, card in parsed:
            items.append(CardImportPreviewItem(
                file_name=file_name,
                file_index=file_index,
                slide_index=slide_index,
                title=card.title,
                industry=card.industry,
                pilot_stream=card.pilot_stream,
                results=[
                    ResultInfo(
                        title=card.result_title_1,
                        before=card.result_old_1,
                        after=card.result_new_1,
                        is_positive=card.is_positive_result_1,
                    ),
                    ResultInfo(
                        title=card.result_title_2,
                        before=card.result_old_2,
                        after=card.result_new_2,
                        is_positive=card.is_positive_result_2,
                    ),
                    ResultInfo(
                        title=card.result_title_3,
                        before=card.result_old_3,
                        after=card.result_new_3,
                        is_positive=card.is_positive_result_3,
                    ),
                ],
                activities=card.activities,
                photo=base64.b64encode(card.photo).decode() if card.photo is not None else None,
            ))

    return CardImportPreviewResult(items=items, errors=errors)

@router.post(
    '/import_multiple',
    summary='Импортировать карточки из нескольких презентаций'
)
async def import_multiple(
    response: Response,
    files: list[UploadFile] = File(...),
    category_id: Optional[uuid.UUID] = None,
    visibility: Optional[CardVisibility] = None,
    selection: Optional[str] = Form(default=None),
    session: Session = Depends(get_session),
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    user, error = _get_user(credentials, session, response)
    if error is not None:
        return error

    if user.role not in [UserRole.author, UserRole.admin]:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Недостаточно прав')

    selected = None
    if selection:
        try:
            raw_selection = json.loads(selection)
            selected = {
                (item.file_index, item.slide_index): item
                for item in (
                    CardImportSelectionItem.model_validate(raw_item)
                    for raw_item in raw_selection
                )
            }
        except (ValueError, TypeError):
            response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
            return Message(msg='Некорректный выбор слайдов')

    if selected is None and (category_id is None or visibility is None):
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
        return Message(msg='Не указаны категория и видимость карточек')

    cards = []
    errors = []
    for file_index, upload in enumerate(files):
        file_name = upload.filename or 'presentation.pptx'
        try:
            file_data = await upload.read()
            parsed = await Card.parse_pptx_slides(
                user.id,
                file_data,
                category_id or uuid.uuid4(),
                visibility or CardVisibility.private,
            )
        except Exception:
            errors.append(_import_error(file_name, 'Не удалось прочитать презентацию'))
            continue

        parsed_count = len(parsed)

        if selected is not None:
            selected_cards = []
            for slide_index, card in parsed:
                item = selected.get((file_index, slide_index))
                if item is None:
                    continue

                card.category_id = item.category_id or category_id
                card.visibility = item.visibility or visibility
                if card.category_id is None or card.visibility is None:
                    errors.append(_import_error(
                        file_name,
                        'Для выбранного слайда не указана категория или видимость',
                    ))
                    continue

                selected_cards.append((slide_index, card))
            parsed = selected_cards

        if len(parsed) == 0:
            if selected is not None and parsed_count > 0:
                continue
            errors.append(_import_error(file_name, 'Слайды с карточками не найдены'))
            continue

        cards.extend(card for _, card in parsed)

    if len(cards) > 0:
        session.add_all(cards)
        session.commit()

    return CardImportMultipleResult(
        ids=[card.id for card in cards],
        count=len(cards),
        errors=errors,
    )

@router.post(
    '/get_categories',
    summary='Получить категории карточек'
)
async def get_categories(
    response: Response, 
    get_category_data: GetCategoryData, 
    session: Session = Depends(get_session), 
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    q = select(CardCategory).offset(get_category_data.offset).limit(get_category_data.limit)
    result = session.exec(q).all()

    return result