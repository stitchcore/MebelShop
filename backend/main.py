
from fastapi import FastAPI, Depends, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, EmailStr
from typing import Optional
import os
import secrets

from database import Base, engine, SessionLocal, get_db
from models import User, Product, Comparison, ComparisonItem
from auth import get_password_hash, verify_password



app = FastAPI(
    title="Кухиња API",
    description="API интернет-магазина кухонной техники",
    version="1.0.0"
)

# Настройка CORS
cors_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "*").split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Создание таблиц базы данных
Base.metadata.create_all(bind=engine)

# МОДЕЛИ ЗАПРОСОВ И ОТВЕТОВ

class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    brand: Optional[str] = None
    price: float
    width: Optional[int] = None
    height: Optional[int] = None
    depth: Optional[int] = None
    description: Optional[str] = None
    image: Optional[str] = None


class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str


class LoginResponse(BaseModel):
    message: str
    access_token: str
    token_type: str
    user_id: int
    username: str


class ComparisonRequest(BaseModel):
    product_ids: list[int]

# НАЧАЛЬНЫЕ ТОВАРЫ МАГАЗИНА

initial_products = [
    {
        "name": "Духовой шкаф Bosch HBF534EB0R",
        "category": "Духовые шкафы",
        "brand": "Bosch",
        "price": 45990,
        "width": 595,
        "height": 595,
        "depth": 548,
        "description": "Электрический духовой шкаф с конвекцией.",
        "image": "images/oven1.jpg"
    },
    {
        "name": "Духовой шкаф Electrolux EOF3H50BK",
        "category": "Духовые шкафы",
        "brand": "Electrolux",
        "price": 52990,
        "width": 594,
        "height": 589,
        "depth": 569,
        "description": "Духовой шкаф с функцией гриля.",
        "image": "images/oven2.jpg"
    },
    {
        "name": "Духовой шкаф Haier HOQ-F5AAN5GB",
        "category": "Духовые шкафы",
        "brand": "Haier",
        "price": 64990,
        "width": 595,
        "height": 595,
        "depth": 568,
        "description": "Современный электрический духовой шкаф.",
        "image": "images/oven3.jpg"
    },
    {
        "name": "Варочная панель Bosch PKE611BA2E",
        "category": "Варочные панели",
        "brand": "Bosch",
        "price": 28990,
        "width": 592,
        "height": 51,
        "depth": 522,
        "description": "Электрическая стеклокерамическая панель.",
        "image": "images/panel1.jpg"
    },
    {
        "name": "Варочная панель Electrolux EHF6241FOK",
        "category": "Варочные панели",
        "brand": "Electrolux",
        "price": 31990,
        "width": 590,
        "height": 38,
        "depth": 520,
        "description": "Стеклокерамическая варочная панель.",
        "image": "images/panel2.jpg"
    },
    {
        "name": "Варочная панель Haier HHX-G64CNB",
        "category": "Варочные панели",
        "brand": "Haier",
        "price": 24990,
        "width": 590,
        "height": 51,
        "depth": 520,
        "description": "Газовая варочная панель.",
        "image": "images/panel3.jpg"
    },
    {
        "name": "Посудомоечная машина Bosch SPV2IKX10E",
        "category": "Посудомоечные машины",
        "brand": "Bosch",
        "price": 49990,
        "width": 448,
        "height": 815,
        "depth": 550,
        "description": "Встраиваемая узкая посудомоечная машина.",
        "image": "images/dishwasher1.jpg"
    },
    {
        "name": "Посудомоечная машина Electrolux EEA917100L",
        "category": "Посудомоечные машины",
        "brand": "Electrolux",
        "price": 57990,
        "width": 596,
        "height": 818,
        "depth": 550,
        "description": "Полноразмерная встраиваемая модель.",
        "image": "images/dishwasher2.jpg"
    },
    {
        "name": "Посудомоечная машина Haier HDWE10-394RU",
        "category": "Посудомоечные машины",
        "brand": "Haier",
        "price": 42990,
        "width": 448,
        "height": 815,
        "depth": 550,
        "description": "Компактная встраиваемая модель.",
        "image": "images/dishwasher3.jpg"
    },
    {
        "name": "Холодильник Liebherr ICSe 5103",
        "category": "Холодильники",
        "brand": "Liebherr",
        "price": 89990,
        "width": 559,
        "height": 1772,
        "depth": 546,
        "description": "Встраиваемый холодильник с морозильной камерой.",
        "image": "images/fridge1.jpg"
    },
    {
        "name": "Холодильник Bosch KIN86VFE0",
        "category": "Холодильники",
        "brand": "Bosch",
        "price": 94990,
        "width": 558,
        "height": 1772,
        "depth": 545,
        "description": "Двухкамерный встраиваемый холодильник.",
        "image": "images/fridge2.jpg"
    },
    {
        "name": "Холодильник Haier HBW5518E",
        "category": "Холодильники",
        "brand": "Haier",
        "price": 76990,
        "width": 540,
        "height": 1770,
        "depth": 545,
        "description": "Встраиваемый холодильник.",
        "image": "images/fridge3.jpg"
    },
    {
        "name": "Микроволновая печь Bosch BFL524MS0",
        "category": "Микроволновые печи",
        "brand": "Bosch",
        "price": 39990,
        "width": 594,
        "height": 382,
        "depth": 317,
        "description": "Встраиваемая микроволновая печь.",
        "image": "images/microwave1.jpg"
    },
    {
        "name": "Микроволновая печь Electrolux LMS4253TMK",
        "category": "Микроволновые печи",
        "brand": "Electrolux",
        "price": 44990,
        "width": 595,
        "height": 388,
        "depth": 377,
        "description": "Встраиваемая микроволновая печь с грилем.",
        "image": "images/microwave2.jpg"
    },
    {
        "name": "Микроволновая печь Haier HMB-MM208SA",
        "category": "Микроволновые печи",
        "brand": "Haier",
        "price": 27990,
        "width": 595,
        "height": 390,
        "depth": 325,
        "description": "Встраиваемая микроволновая печь.",
        "image": "images/microwave3.jpg"
    }
]


# ДОБАВЛЕНИЕ ТОВАРОВ В БАЗУ

def seed_products():
    db = SessionLocal()

    try:
        existing_names = {
            name for (name,) in db.query(Product.name).all()
        }

        for item in initial_products:
            if item["name"] not in existing_names:
                db.add(Product(**item))

        db.commit()

    finally:
        db.close()


seed_products()


# АВТОРИЗАЦИЯ И ПОЛЬЗОВАТЕЛИ

# Хранилище активных токенов
active_tokens = {}


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db)
):
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Необходимо войти в аккаунт"
        )

    parts = authorization.split()

    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Неверный формат токена"
        )

    token = parts[1]
    user_id = active_tokens.get(token)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Сессия истекла. Войдите повторно"
        )

    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Пользователь не найден"
        )

    return user


# ОСНОВНЫЕ МАРШРУТЫ

@app.get("/")
def home():
    return {
        "message": "Добро пожаловать в API магазина Кухиња!"
    }


@app.get("/health")
def health():
    return {"status": "ok"}


# Получение всех товаров
@app.get("/products", response_model=list[ProductResponse])
def get_products(db: Session = Depends(get_db)):
    return db.query(Product).all()


# Получение товара по ID
@app.get("/products/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Товар не найден"
        )

    return product


# РЕГИСТРАЦИЯ И ВХОД

@app.post("/register", response_model=UserResponse)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(
            status_code=400,
            detail="Пользователь с таким email уже существует"
        )

    if db.query(User).filter(User.username == data.username).first():
        raise HTTPException(
            status_code=400,
            detail="Это имя пользователя уже занято"
        )

    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Пароль должен содержать минимум 8 символов"
        )

    user = User(
        username=data.username,
        email=data.email,
        password_hash=get_password_hash(data.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@app.post("/login", response_model=LoginResponse)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if user is None or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Неверный email или пароль"
        )

    token = secrets.token_urlsafe(32)
    active_tokens[token] = user.id

    return {
        "message": "Вход выполнен успешно",
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "username": user.username
    }


# Информация о текущем пользователе
@app.get("/me", response_model=UserResponse)
def get_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


# Выход из аккаунта
@app.post("/logout")
def logout(
    authorization: Optional[str] = Header(default=None)
):
    if authorization:
        parts = authorization.split()

        if len(parts) == 2:
            token = parts[1]
            active_tokens.pop(token, None)

    return {"message": "Выход выполнен успешно"}


# СРАВНЕНИЕ ТОВАРОВ

@app.post("/comparisons")
def create_comparison(
    data: ComparisonRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not data.product_ids:
        raise HTTPException(
            status_code=400,
            detail="Выберите товары для сравнения"
        )

    if len(data.product_ids) != len(set(data.product_ids)):
        raise HTTPException(
            status_code=400,
            detail="В списке есть повторяющиеся товары"
        )

    products = db.query(Product).filter(
        Product.id.in_(data.product_ids)
    ).all()

    if len(products) != len(data.product_ids):
        raise HTTPException(
            status_code=404,
            detail="Один или несколько товаров не найдены"
        )

    comparison = Comparison(user_id=current_user.id)

    db.add(comparison)
    db.flush()

    for product_id in data.product_ids:
        item = ComparisonItem(
            comparison_id=comparison.id,
            product_id=product_id
        )
        db.add(item)

    db.commit()
    db.refresh(comparison)

    return {
        "message": "Сравнение сохранено",
        "comparison_id": comparison.id
    }


@app.get("/comparisons")
def get_comparisons(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comparisons = db.query(Comparison).filter(
        Comparison.user_id == current_user.id
    ).all()

    result = []

    for comparison in comparisons:
        items = db.query(ComparisonItem).filter(
            ComparisonItem.comparison_id == comparison.id
        ).all()

        result.append({
            "id": comparison.id,
            "created_at": comparison.created_at,
            "products": [
                {
                    "id": item.product.id,
                    "name": item.product.name,
                    "price": item.product.price
                }
                for item in items
            ]
        })

    return result
