import os
from datetime import timedelta


from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import bcrypt




BASE_DIR = os.path.abspath(os.path.dirname(__file__))

def create_app():
    app = Flask(__name__, static_folder=None)
    CORS(app, supports_credentials=True)

    # Config
    db_path = os.path.join(BASE_DIR, "app.db")
    # SQLite: em Windows precisa usar sqlite:///c:/caminho/app.db (URI com / triplo)
    default_uri = "sqlite:///" + db_path.replace('\\', '/')
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL", default_uri)

    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "CHANGE_ME_SUPER_SECRET_CHANGE_ME")

    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)

    db.init_app(app)
    jwt.init_app(app)

    return app


db = SQLAlchemy()
jwt = JWTManager()


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.func.now())


class UserList(db.Model):
    __tablename__ = "user_list"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    media_type = db.Column(db.String(16), nullable=False)  # movie|tv
    media_id = db.Column(db.Integer, nullable=False, index=True)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    __table_args__ = (
        db.UniqueConstraint("user_id", "media_type", "media_id", name="uq_user_media"),
    )


app = create_app()


with app.app_context():
    db.create_all()


def user_to_public(u: User):
    return {"id": u.id, "name": u.name, "email": u.email}


@app.get("/api/health")
def health():
    return jsonify({"ok": True})


@app.post("/api/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "name, email e password são obrigatórios"}), 400
    if len(password) < 6:
        return jsonify({"error": "Senha mínima 6 caracteres"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email já cadastrado"}), 409

    pw_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    

    u = User(name=name, email=email, password_hash=pw_hash)

    db.session.add(u)
    db.session.commit()
    return jsonify({"user": user_to_public(u)}), 201


@app.post("/api/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "email e password são obrigatórios"}), 400

    u = User.query.filter_by(email=email).first()
    if not u:
        return jsonify({"error": "Credenciais inválidas"}), 401

    try:
        ok = bcrypt.checkpw(password.encode('utf-8'), u.password_hash.encode('utf-8'))

    except Exception:
        ok = False
    if not ok:
        return jsonify({"error": "Credenciais inválidas"}), 401

        return jsonify({"error": "Credenciais inválidas"}), 401

    token = create_access_token(identity=str(u.id))
    return jsonify({"token": token, "user": user_to_public(u)})


@app.post("/api/logout")
def logout():
    # JWT stateless; frontend can delete token.
    return jsonify({"ok": True})


@app.get("/api/me")
@jwt_required()
def me():
    uid = int(get_jwt_identity())
    u = User.query.get(uid)
    if not u:
        return jsonify({"error": "Usuário não encontrado"}), 404
    return jsonify({"user": user_to_public(u)})


@app.get("/api/list")
@jwt_required()
def get_list():
    uid = int(get_jwt_identity())
    items = (
        UserList.query.filter_by(user_id=uid)
        .order_by(UserList.created_at.desc())
        .all()
    )
    # retorna conjunto simples
    out = [{"media_type": it.media_type, "media_id": it.media_id} for it in items]
    return jsonify({"items": out})


@app.post("/api/list/toggle")
@jwt_required()
def toggle_list():
    uid = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    media_type = (data.get("media_type") or "movie").strip()
    media_id = data.get("media_id")

    if media_type not in ("movie", "tv"):
        return jsonify({"error": "media_type inválido"}), 400
    if media_id is None:
        return jsonify({"error": "media_id é obrigatório"}), 400

    existing = UserList.query.filter_by(
        user_id=uid, media_type=media_type, media_id=media_id
    ).first()

    if existing:
        db.session.delete(existing)
        db.session.commit()
        return jsonify({"inList": False})

    new_item = UserList(user_id=uid, media_type=media_type, media_id=int(media_id))
    db.session.add(new_item)
    db.session.commit()
    return jsonify({"inList": True})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5000")), debug=True)

