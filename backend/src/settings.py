from decouple import config

ENVIRONMENT = config('environment', default='DEV').strip().upper()
COOKIE_SECURE = ENVIRONMENT == 'RELEASE'
