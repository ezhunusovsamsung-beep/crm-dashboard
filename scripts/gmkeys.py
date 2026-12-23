#!/usr/bin/env python3
"""Создаёт ключи и коды для маржи. Запускать только чтобы сменить коды: python3 scripts/gmkeys.py
gmkeys.json (в репозиторий): открытые ключи и закрытые ключи, зашифрованные кодом. Сами коды только печатаются на экран.
После смены кодов заново запусти scripts/plan.py, иначе старый gm.json не откроется."""
import os, json, base64, secrets
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization as S, hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
ITER = 600000
b = lambda x: base64.b64encode(x).decode()
out = {'iter': ITER, 'keys': {}}
for who in ['Команда А', 'Команда В', 'Актобе', 'Уральск', 'Костанай', 'all']:
    raw = ''.join(secrets.choice('ABCDEFGHJKMNPQRSTUVWXYZ23456789') for _ in range(12))
    k = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    salt, iv = os.urandom(16), os.urandom(12)
    aes = PBKDF2HMAC(hashes.SHA256(), 32, salt, ITER).derive(raw.encode())
    priv = k.private_bytes(S.Encoding.DER, S.PrivateFormat.PKCS8, S.NoEncryption())
    out['keys'][who] = {'pub': b(k.public_key().public_bytes(S.Encoding.DER, S.PublicFormat.SubjectPublicKeyInfo)),
                        'salt': b(salt), 'iv': b(iv), 'priv': b(AESGCM(aes).encrypt(iv, priv, None))}
    print(who, '-'.join(raw[i:i + 4] for i in (0, 4, 8)))
json.dump(out, open('gmkeys.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
