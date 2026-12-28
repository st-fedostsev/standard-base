from fastapi import APIRouter, Request, Depends, Security, Response, status, UploadFile, Form
from sqlmodel import Session, select, column, or_, and_, func
from database.session import get_session
from models import User, AuthCode, UserRole, Card, CardCategory, CardStatus, CardVisibility, LogEvent, LogName, LogStatus, LogCategory
from notifiers.email_notifier import EmailNotifier, get_email_notifier
from schemas.cards import *
from schemas.common import Message
from auth.auth_handler import access_security, refresh_security
from fastapi_jwt import JwtAuthorizationCredentials
from datetime import timedelta, datetime, timezone
from collections import Counter
from decouple import config
from typing import Optional, Annotated
from pydantic import WithJsonSchema
import uuid
import asyncio
import base64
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

def _get_accessible_cards_query(session: Session, credentials: Optional[JwtAuthorizationCredentials]):
    """Запрос карточек с учётом роли пользователя. None — пользователь из токена не найден."""
    q = select(Card).where(and_(
        Card.visibility == CardVisibility.public,
        Card.status == CardStatus.published,
    ))
    if credentials is None:
        return q

    user_id = uuid.UUID(credentials['id'])
    user = session.exec(select(User).where(User.id == user_id)).first()
    if user is None:
        return None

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
    return q


def _author_display_name(author: Optional[User]) -> str:
    if author is None:
        return 'Неизвестно'
    parts = [author.last_name, author.first_name, author.patronymic]
    return ' '.join(part for part in parts if part) or 'Неизвестно'


def _card_results(card: Card) -> list[tuple[str, float, float, bool]]:
    return [
        (card.result_title_1, card.result_old_1, card.result_new_1, card.is_positive_result_1),
        (card.result_title_2, card.result_old_2, card.result_new_2, card.is_positive_result_2),
        (card.result_title_3, card.result_old_3, card.result_new_3, card.is_positive_result_3),
    ]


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
    q = _get_accessible_cards_query(session, credentials)
    if q is None:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Пользователь не найден')

    if card_get_data.created_from is not None:
        q = q.where(Card.created_at >= card_get_data.created_from)
    if card_get_data.created_to is not None:
        q = q.where(Card.created_at < card_get_data.created_to)
    if card_get_data.title is not None:
        q = q.where(column('title').ilike(f'%{card_get_data.title}%'))
    if card_get_data.author_ids is not None:
        q = q.where(column('author_id').in_(card_get_data.author_ids))
    if card_get_data.statuses is not None:
        q = q.where(column('status').in_(card_get_data.statuses))
    if card_get_data.categories is not None:
        q = q.where(column('category_id').in_(card_get_data.categories))
    if card_get_data.visibilities is not None:
        q = q.where(column('visibility').in_(card_get_data.visibilities))

    count = session.exec(
        select(func.count()).select_from(q.subquery())
    ).one()

    q = q.offset(card_get_data.offset).limit(card_get_data.limit)
    cards = session.exec(q).all()

    result = []
    for card in cards:
        q = select(CardCategory).where(CardCategory.id == card.category_id)
        category = session.exec(q).first()
        if category is None:
            continue
        q = select(User).where(User.id == card.author_id)
        author = session.exec(q).first()
        author_info = None
        if author is not None:
            author_info = AuthorInfo(**dict(author))
        else:
            author_info = AuthorInfo(
                id=card.author_id,
                first_name='Неизвестно',
                last_name='Неизвестно',
                patronymic='Неизвестно'
            )
        result.append(CardGetResult(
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
        ))

    return CardGetResultWithCount(count=count, result=result)


@router.post(
    '/get_analytics',
    summary='Получить итоги и эффекты по опубликованным карточкам'
)
async def get_analytics(
    response: Response,
    analytics_data: CardAnalyticsData,
    session: Session = Depends(get_session),
    credentials: JwtAuthorizationCredentials = Security(access_security)
):
    q = _get_accessible_cards_query(session, credentials)
    if q is None:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Пользователь не найден')

    q = q.where(Card.status == CardStatus.published)
    if analytics_data.created_from is not None:
        q = q.where(Card.created_at >= analytics_data.created_from)
    if analytics_data.created_to is not None:
        q = q.where(Card.created_at < analytics_data.created_to)
    cards = session.exec(q).all()

    category_ids = {card.category_id for card in cards}
    author_ids = {card.author_id for card in cards}

    categories_map = {}
    if category_ids:
        categories = session.exec(select(CardCategory).where(CardCategory.id.in_(category_ids))).all()
        categories_map = {category.id: category for category in categories}

    authors_map = {}
    if author_ids:
        authors = session.exec(select(User).where(User.id.in_(author_ids))).all()
        authors_map = {author.id: author for author in authors}

    category_counts = Counter()
    industry_counts = Counter()
    month_counts = Counter()
    author_counts = Counter()
    total_results = 0
    improved_results = 0
    growth_sum = 0.0
    top_candidates = []

    for card in cards:
        category_counts[card.category_id] += 1
        industry = (card.industry or '').strip()
        if industry:
            industry_counts[industry] += 1
        if card.created_at is not None:
            month_counts[card.created_at.strftime('%Y-%m')] += 1
        if card.author_id in authors_map:
            author_counts[card.author_id] += 1

        best_result = None
        for title, before, after, is_positive in _card_results(card):
            if before is None or before <= 0:
                continue
            total_results += 1
            if not is_positive:
                continue
            growth = abs(after - before) / before * 100
            improved_results += 1
            growth_sum += growth
            if growth <= 0:
                continue
            if best_result is None or growth > best_result[0]:
                best_result = (growth, title, before, after)

        if best_result is not None:
            top_candidates.append((best_result[0], card, best_result[1], best_result[2], best_result[3]))

    top_candidates.sort(key=lambda item: (-item[0], item[1].title))
    top_cards = [
        AnalyticsTopCard(
            id=card.id,
            title=card.title,
            category=categories_map[card.category_id].name if card.category_id in categories_map else None,
            author=_author_display_name(authors_map.get(card.author_id)),
            result_title=result_title,
            before=before,
            after=after,
            effect_percent=round(effect, 1),
        )
        for effect, card, result_title, before, after in top_candidates[:5]
    ]

    categories_result = sorted(
        [
            AnalyticsCategory(
                id=category_id,
                name=categories_map[category_id].name if category_id in categories_map else 'Без категории',
                count=count,
            )
            for category_id, count in category_counts.items()
        ],
        key=lambda item: (-item.count, item.name.lower()),
    )
    industries_result = [
        AnalyticsNameCount(name=name, count=count)
        for name, count in sorted(industry_counts.items(), key=lambda item: (-item[1], item[0].lower()))
    ]
    months_result = [
        AnalyticsMonth(month=month, count=month_counts[month])
        for month in sorted(month_counts)
    ]
    authors_result = sorted(
        [
            AnalyticsAuthor(
                id=author_id,
                name=_author_display_name(authors_map.get(author_id)),
                count=count,
            )
            for author_id, count in author_counts.items()
        ],
        key=lambda item: (-item.count, item.name.lower()),
    )

    return CardAnalyticsResult(
        total_cards=len(cards),
        metrics=AnalyticsMetrics(
            total_results=total_results,
            improved_results=improved_results,
            average_growth=round(growth_sum / improved_results, 1) if improved_results else 0.0,
        ),
        categories=categories_result,
        industries=industries_result,
        months=months_result,
        authors=authors_result,
        top_cards=top_cards,
    )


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
    if not credentials:
        response.status_code = status.HTTP_401_UNAUTHORIZED
        return Message(msg='Не передан JWT токен или JWT токен неверный')
    user_id = uuid.UUID(credentials['id'])
    q = select(User).where(User.id == user_id)
    user = session.exec(q).first()
    if user is None:
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Пользователь не найден')

    q = select(Card).where(Card.id == card_export_data.id)
    card = session.exec(q).first()
    if card is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Карточка не найдена')
    
    if (card.visibility == CardVisibility.private) and (user.id != card.author_id) and (user.role != UserRole.admin):
        response.status_code = status.HTTP_403_FORBIDDEN
        return Message(msg='Недостаточно прав')
    
    result = await card.to_pptx()
    return Response(
        content=result,
        media_type='application/vnd.openxmlformats-officedocument.presentationml.presentation',
        headers={
            'Content-Disposition': f"attachment; filename*=UTF-8''{quote(card.title)}.pptx"
        }
    )

@router.post(
    '/export_multiple',
    summary='Экспортировать несколько карточек'
)
async def export(   
    response: Response,
    card_export_multiple_data: CardExportMultipleData,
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

    q = select(Card).where(column('id').in_(card_export_multiple_data.ids))
    cards = session.exec(q).all()
    if cards is None or len(cards) == 0:
        response.status_code = status.HTTP_404_NOT_FOUND
        return Message(msg='Карточка не найдена')
    
    for card in cards:
        if (card.visibility == CardVisibility.private) and (user.id != card.author_id) and (user.role != UserRole.admin):
            response.status_code = status.HTTP_403_FORBIDDEN
            return Message(msg='Недостаточно прав')
    
    result = await Card.merge_to_pptx(cards)
    return Response(
        content=result,
        media_type='application/vnd.openxmlformats-officedocument.presentationml.presentation',
        headers={
            'Content-Disposition': f"attachment; filename*=UTF-8''export.pptx"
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