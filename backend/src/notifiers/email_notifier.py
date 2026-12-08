import aiohttp
from .base_notifier import BaseNotifier
from decouple import config
from typing import Any
import aiosmtplib
import ssl
from email.message import EmailMessage
from pathlib import Path

SMTP_SERVER = config('smtp_server')
SMTP_PORT = int(config('smtp_port'))
SMTP_EMAIL = config('smtp_email')
SMTP_PASSWORD = config('smtp_password')
ENVIRONMENT = config('environment')
DOMAIN = config('domain')
INVITE_URI = config('invite_uri')

BASE_DIR = Path(__file__).parent.resolve()
TEMPLATE = (BASE_DIR / 'templates' / 'mail.html').read_text(encoding='utf-8')
INVITE_TEMPLATE = (BASE_DIR / 'templates' / 'invite.html').read_text(encoding='utf-8')


def format_hours(hours: int) -> str:
    """Часы с правильным окончанием: 1 час, 2 часа, 5 часов."""
    if hours % 10 == 1 and hours % 100 != 11:
        suffix = 'час'
    elif hours % 10 in (2, 3, 4) and hours % 100 not in (12, 13, 14):
        suffix = 'часа'
    else:
        suffix = 'часов'

    return f'{hours} {suffix}'


def format_duration(hours: int) -> str:
    """Срок приглашения: дни, если срок кратен суткам, иначе часы."""
    if hours >= 24 and hours % 24 == 0:
        days = hours // 24

        if days % 10 == 1 and days % 100 != 11:
            suffix = 'день'
        elif days % 10 in (2, 3, 4) and days % 100 not in (12, 13, 14):
            suffix = 'дня'
        else:
            suffix = 'дней'

        return f'{days} {suffix}'

    return format_hours(hours)

class EmailNotifier(BaseNotifier):
    async def notify(self, dst: str, subject: str, message: str) -> Any:
        #print(f'notify: {dst} {message}')
        msg = EmailMessage()
        msg['From'] = SMTP_EMAIL
        msg['To'] = dst
        msg['Subject'] = subject
        msg.set_content(message)
        await aiosmtplib.send(
            msg,
            hostname=SMTP_SERVER,
            port=SMTP_PORT,
            username=SMTP_EMAIL,
            password=SMTP_PASSWORD,
            start_tls=True
        )

    async def notify_code(self, dst: Any, subject: str, code: str, ttl_minutes: int) -> Any:
        html = TEMPLATE.replace('{{CODE}}', code).replace('{{TTL_MINUTES}}', str(ttl_minutes))
        msg = EmailMessage()
        msg['From'] = SMTP_EMAIL
        msg['To'] = dst
        msg['Subject'] = subject
        msg.set_content(f'Ваш код: {code}\nДействителен: {ttl_minutes} минут')
        msg.add_alternative(html, subtype='html')
        await aiosmtplib.send(
            msg,
            hostname=SMTP_SERVER,
            port=SMTP_PORT,
            username=SMTP_EMAIL,
            password=SMTP_PASSWORD,
            start_tls=True
        )

    async def notify_invite(self, dst: Any, subject: str, code: str, ttl_hours: int) -> Any:
        invite_url = f'http://{DOMAIN}/{INVITE_URI}?code={code}'
        html = (
            INVITE_TEMPLATE
            .replace('{{INVITE_URL}}', invite_url)
            .replace('{{TTL_HOURS}}', format_duration(ttl_hours))
        )
        msg = EmailMessage()
        msg['From'] = SMTP_EMAIL
        msg['To'] = dst
        msg['Subject'] = subject
        msg.set_content(
            f'Вы приглашены в «БАЗУ СТАНДАРТОВ И ПРАКТИК».\n\n'
            f'Для активации аккаунта перейдите по ссылке:\n{invite_url}\n\n'
            f'Ссылка действительна в течение {format_duration(ttl_hours)}.'
        )
        msg.add_alternative(html, subtype='html')
        await aiosmtplib.send(
            msg,
            hostname=SMTP_SERVER,
            port=SMTP_PORT,
            username=SMTP_EMAIL,
            password=SMTP_PASSWORD,
            start_tls=True
        )

class MockNotifier(BaseNotifier):
    async def notify(self, dst: str, subject: str, message: str) -> Any:
        print(f'Notification: {dst} {subject} {message}')
    
    async def notify_code(self, dst: Any, subject: str, code: str, ttl_minutes: int) -> Any:
        print(f'Notification: {dst} {subject} {code} {ttl_minutes}')

    async def notify_invite(self, dst: Any, subject: str, code: str, ttl_hours: int) -> Any:
        print(
            f'Notification: {dst} {subject} '
            f'http://{DOMAIN}/{INVITE_URI}?code={code} '
            f'Срок действия: {format_duration(ttl_hours)}'
        )

EMAIL_NOTIFIER = None
if ENVIRONMENT == 'DEV':
    EMAIL_NOTIFIER = MockNotifier()
elif ENVIRONMENT == 'RELEASE':
    EMAIL_NOTIFIER = EmailNotifier()
def get_email_notifier():
    return EMAIL_NOTIFIER