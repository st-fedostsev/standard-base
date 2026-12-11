from sqlmodel import Field, Session, SQLModel, Relationship, Column, Enum, JSON
from sqlmodel import LargeBinary
import uuid
import enum
from .guid import GUID
import datetime
import asyncio
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.dml.color import RGBColor
from pptx.parts.image import Image
from utils import pptx
import io
from pathlib import Path
from copy import deepcopy

class CardStatus(str, enum.Enum):
    draft = 'draft'
    review = 'review'
    published = 'published'
    returned = 'returned'
    archived = 'archived'

class CardVisibility(str, enum.Enum):
    public = 'public'
    protected = 'protected'
    private = 'private'

class CardCategory(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, sa_column=Column(GUID, primary_key=True))
    name: str = Field(nullable=False)

BASE_DIR = Path(__file__).parent.resolve()
TEMPLATE_PATH = (BASE_DIR / 'templates' / 'template.pptx')
DEFAULT_PHOTO_PATH = (BASE_DIR / 'templates' / 'nophoto.jpg')

class Card(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, sa_column=Column(GUID, primary_key=True))
    title: str = Field()
    industry: str = Field()
    pilot_stream: str = Field()
    result_title_1: str = Field()
    is_positive_result_1: bool = Field(default=False, nullable=False)
    result_old_1: float = Field()
    result_new_1: float = Field()
    result_title_2: str = Field()
    is_positive_result_2: bool = Field(default=False, nullable=False)
    result_old_2: float = Field()
    result_new_2: float = Field()
    result_title_3: str = Field()
    is_positive_result_3: bool = Field(default=False, nullable=False)
    result_old_3: float = Field()
    result_new_3: float = Field()
    activities: list[str] = Field(sa_column=Column(JSON))
    photo: bytes = Field(sa_column=Column(LargeBinary))
    category_id: uuid.UUID = Field(sa_column=Column(GUID))
    author_id: uuid.UUID = Field(sa_column=Column(GUID))
    status: CardStatus = Field(default=CardStatus.review, sa_column=Column(Enum(CardStatus)))
    visibility: CardVisibility = Field(default=CardVisibility.private, sa_column=Column(Enum(CardVisibility)))
    created_at: datetime.datetime = Field()

    def _format_result_percent(self, x) -> str:
        if x > 0:
            return f'+{x}'
        return str(x)

    def _get_formatted_percent(self, old: float, new: float) -> str:
        result = int((new / old - 1) * 100)
        return self._format_result_percent(result)

    @staticmethod
    def _parse_number(value) -> float:
        try:
            return float(str(value).replace(',', '.').strip())
        except (TypeError, ValueError):
            return 0.0

    @staticmethod
    def _is_positive_arrow(arrow, red: RGBColor) -> bool:
        try:
            return arrow.fill.fore_color.rgb != red
        except Exception:
            return True

    @staticmethod
    def _card_from_slide(slide, user_id: uuid.UUID, category_id: uuid.UUID, visibility: CardVisibility):
        shapes_sorted = list(pptx.iter_shapes(slide.shapes))
        shapes_sorted.sort(key=lambda x: (x.top, x.left))

        texts = [
            shape.text_frame.text
            for shape in shapes_sorted
            if shape.has_text_frame
        ]
        if len(texts) < 30:
            return None

        marker = 'Примеры вскрытия резервов производительности'
        if not any(marker in text for text in texts):
            return None

        photo = None
        arrows = []
        for shape in shapes_sorted:
            if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                photo = shape.image.blob
                continue
            if shape.shape_type != MSO_SHAPE_TYPE.AUTO_SHAPE:
                continue
            if shape.auto_shape_type != MSO_SHAPE.UP_ARROW:
                continue
            arrows.append(shape)
        arrows.sort(key=lambda x: (x.top, x.left))
        if len(arrows) < 3:
            return None

        red = RGBColor.from_string('FF0000')
        activities_max_idx = len(texts) - 30
        activities = []
        for i in range(9, activities_max_idx + 1):
            for line in texts[i].splitlines():
                line = line.strip()
                if line:
                    activities.append(line)

        title_block = texts[2].split('\n')
        title = title_block[0].strip()
        industry = title_block[1].strip() if len(title_block) > 1 else ''

        return Card(
            title=title,
            industry=industry,
            pilot_stream=texts[3].strip(),
            result_title_1=texts[8].strip(),
            is_positive_result_1=Card._is_positive_arrow(arrows[0], red),
            result_old_1=Card._parse_number(texts[-24]),
            result_new_1=Card._parse_number(texts[-28]),

            result_title_2=texts[-20].strip(),
            is_positive_result_2=Card._is_positive_arrow(arrows[1], red),
            result_old_2=Card._parse_number(texts[-14]),
            result_new_2=Card._parse_number(texts[-16]),

            result_title_3=texts[-10].strip(),
            is_positive_result_3=Card._is_positive_arrow(arrows[2], red),
            result_old_3=Card._parse_number(texts[-3]),
            result_new_3=Card._parse_number(texts[-5]),

            photo=photo,
            activities=activities,
            category_id=category_id,
            author_id=user_id,
            status=CardStatus.review,
            visibility=visibility,
            created_at=datetime.datetime.now(datetime.timezone.utc)
        )

    @staticmethod
    async def parse_pptx_slides(
        user_id: uuid.UUID,
        file_data: bytes,
        category_id: uuid.UUID,
        visibility: CardVisibility,
    ):
        """Разбирает все слайды-карточки презентации, не сохраняя их в БД."""
        presentation = Presentation(io.BytesIO(file_data))
        result = []
        for slide_index, slide in enumerate(presentation.slides, start=1):
            card = Card._card_from_slide(slide, user_id, category_id, visibility)
            if card is not None:
                result.append((slide_index, card))
        return result

    @staticmethod
    async def from_pptx_slides(
        user_id: uuid.UUID,
        file_data: bytes,
        category_id: uuid.UUID,
        visibility: CardVisibility,
    ):
        parsed = await Card.parse_pptx_slides(user_id, file_data, category_id, visibility)
        return [card for _, card in parsed]

    @staticmethod
    async def from_pptx(user_id: uuid.UUID, file_data: bytes, category_id: uuid.UUID, visibility: CardVisibility):
        cards = await Card.from_pptx_slides(user_id, file_data, category_id, visibility)
        return cards[0] if cards else None

    async def to_presentation(self) -> Presentation:
        presentation = Presentation(TEMPLATE_PATH)

        results = [
            self.is_positive_result_1,
            self.is_positive_result_2,
            self.is_positive_result_3
        ]
        arrows_up = [
            self.result_new_1 > self.result_old_1,
            self.result_new_2 > self.result_old_2,
            self.result_new_3 > self.result_old_3,
        ]
        
        arrows = []
        for slide in presentation.slides:
            for shape in pptx.iter_shapes(slide.shapes):
                if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                    slide_part, rId = shape.part, shape._element.blip_rId
                    image_part = slide_part.related_part(rId)
                    if self.photo is not None:
                        image_part.blob = self.photo
                    else:
                        with open(DEFAULT_PHOTO_PATH, 'rb') as f:
                            image_part.blob = f.read()
                    continue
                if shape.shape_type != MSO_SHAPE_TYPE.AUTO_SHAPE:
                    continue
                if shape.auto_shape_type != MSO_SHAPE.UP_ARROW:
                    continue
                
                arrows.append(shape)

        arrows.sort(key=lambda x: (x.top, x.left))
        for i, shape in enumerate(arrows):
                xfrm = shape._element.spPr.get_or_add_xfrm()
                if not results[i]:
                    shape.fill.solid()
                    shape.fill.fore_color.rgb = RGBColor.from_string('FF0000')
                if not arrows_up[i]:
                    current_flip = bool(int(xfrm.get('flipV') or "0"))
                    new_flip = '0' if current_flip else '1'
                    xfrm.set('flipV', new_flip)
        
        percents = []
        for i, _, shape in pptx.find_all_by_token(presentation, '%'):
            percents.append(shape)
        
        percents.sort(key=lambda x: (x.top, x.left))
        for i, shape in enumerate(percents):
            xfrm = shape._element.spPr.get_or_add_xfrm()
            if not results[i]:
                for paragraph in shape.text_frame.paragraphs:
                    for run in paragraph.runs:
                        run.font.color.rgb = RGBColor.from_string('FF0000')

        await asyncio.to_thread(
            pptx.render, 
            presentation, 
            {
                'title': self.title,
                'industry': self.industry,
                'pilot_stream': self.pilot_stream.upper(),
                'result_title_1': self.result_title_1,
                'result_old_1': '{:.1f}'.format(self.result_old_1),
                'result_new_1': '{:.1f}'.format(self.result_new_1),
                'result_percent_1': self._get_formatted_percent(self.result_old_1, self.result_new_1),
                'result_title_2': self.result_title_2,
                'result_old_2': '{:.1f}'.format(self.result_old_2),
                'result_new_2': '{:.1f}'.format(self.result_new_2),
                'result_percent_2': self._get_formatted_percent(self.result_old_2, self.result_new_2),
                'result_title_3': self.result_title_3,
                'result_old_3': '{:.1f}'.format(self.result_old_3),
                'result_new_3': '{:.1f}'.format(self.result_new_3),
                'result_percent_3': self._get_formatted_percent(self.result_old_3, self.result_new_3),
                'multiplier': '{:.2f}'.format(float(self.result_new_1) / float(self.result_old_1))
            }
        )
        slide, shape = await asyncio.to_thread(pptx.find_by_token, presentation, '{{activities}}')
        pptx.fill_list(shape.text_frame, self.activities)
        return presentation

    async def to_pptx(self) -> bytes:
        prs = await self.to_presentation()
        buf = io.BytesIO()
        prs.save(buf)
        return buf.getvalue()
    
    @staticmethod
    async def merge_to_pptx(cards) -> bytes:
        if len(cards) == 0:
            return None
        
        if len(cards) == 1:
            return await cards[0].to_pptx()
        
        base_prs = await cards[0].to_presentation()
        blank_layout = base_prs.slide_layouts[0]

        for card in cards[1:]:
            prs = await card.to_presentation()
            for slide in prs.slides:
                new_slide = base_prs.slides.add_slide(blank_layout)

                for placeholder in list(new_slide.placeholders):
                    element = placeholder.element
                    element.getparent().remove(element)

                for shape in slide.shapes:
                    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                        picture = new_slide.shapes.add_picture(
                            io.BytesIO(shape.image.blob),
                            shape.left,
                            shape.top,
                            width=shape.width,
                            height=shape.height
                        )
                        picture.crop_left = shape.crop_left
                        picture.crop_right = shape.crop_right
                        picture.crop_top = shape.crop_top
                        picture.crop_bottom = shape.crop_bottom
                        picture.rotation = shape.rotation
                    else:
                        new_slide.shapes._spTree.insert_element_before(
                            deepcopy(shape.element), "p:extLst"
                        )
        
        buf = io.BytesIO()
        base_prs.save(buf)
        return buf.getvalue()