from decouple import config

ENVIRONMENT = config('environment', default='DEV').strip().upper()
COOKIE_SECURE = config(
    'cookie_secure',
    default=ENVIRONMENT == 'RELEASE',
    cast=bool,
)
