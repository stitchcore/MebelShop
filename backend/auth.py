
from pwdlib import PasswordHash

# Создаём инструмент для хеширования паролей
password_hash = PasswordHash.recommended()


# Хеширование пароля при регистрации
def get_password_hash(password: str) -> str:
    return password_hash.hash(password)


# Проверка пароля при входе
def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )
