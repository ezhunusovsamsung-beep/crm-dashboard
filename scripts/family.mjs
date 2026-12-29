// Шифрует данные семейной страницы. Открытые суммы и код доступа в репозиторий не класть.
// Новый код:  FAMILY_CODE=... node scripts/family.mjs init данные.json
// Обновление: node scripts/family.mjs update данные.json   (код не нужен, хватает открытого ключа)
import fs from 'node:fs';
import {webcrypto as c} from 'node:crypto';
const S=c.subtle,F=new URL('../family/data.json',import.meta.url),b=x=>Buffer.from(x).toString('base64'),rnd=n=>c.getRandomValues(new Uint8Array(n));
const [mode,file]=process.argv.slice(2),A={name:'RSA-OAEP',hash:'SHA-256'};
if(!['init','update'].includes(mode)||!file)throw new Error('init|update данные.json');
const data=JSON.parse(fs.readFileSync(file,'utf8'));
if(data.months?.length!==12||!Array.isArray(data.cats)||!Array.isArray(data.goals))throw new Error('Неверный формат данных');
let e;
if(mode==='init'){
  const code=(process.env.FAMILY_CODE||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<20)throw new Error('Код короче 20 знаков');
  const kp=await S.generateKey({...A,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt']);
  const salt=rnd(16),privIv=rnd(12),iter=600000;
  const base=await S.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
  const k=await S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt']);
  e={v:1,iter,salt:b(salt),privIv:b(privIv),priv:b(await S.encrypt({name:'AES-GCM',iv:privIv},k,await S.exportKey('pkcs8',kp.privateKey))),pub:b(await S.exportKey('spki',kp.publicKey))};
}else e=JSON.parse(fs.readFileSync(F,'utf8'));
const raw=rnd(32),iv=rnd(12),pub=await S.importKey('spki',Buffer.from(e.pub,'base64'),A,false,['encrypt']);
e.key=b(await S.encrypt({name:'RSA-OAEP'},pub,raw));e.iv=b(iv);
// дополняем пробелами до 4 КБ, чтобы размер файла не выдавал число записей
let t=JSON.stringify(data);t=t.padEnd(Math.ceil(t.length/4096)*4096);
e.data=b(await S.encrypt({name:'AES-GCM',iv},await S.importKey('raw',raw,'AES-GCM',false,['encrypt']),new TextEncoder().encode(t)));
fs.writeFileSync(F,JSON.stringify(e));
