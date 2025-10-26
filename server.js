const config = require('./config/dot-env');
const express = require('express');
require('./models/index');
const cors = require('./cors');


/*
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import ExcelJS from 'exceljs';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'change-me';

if(!process.env.DATABASE_URL){ console.error('DATABASE_URL missing'); process.exit(1); }
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: (() => {
    try{ const u = new URL(process.env.DATABASE_URL); 
      return (u.hostname && !['localhost','127.0.0.1'].includes(u.hostname)) ? { rejectUnauthorized:false } : false;
    }catch{ return false; }
  })()
});

app.use(cors({ origin: ['http://localhost:4200'], credentials:false }));
app.use(bodyParser.json());

async function ensureSchema(){
  await pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('superadmin','cashier','viewer')),
    first_name TEXT, last_name TEXT, email TEXT,
    avatar_emoji TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS products (
    id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents>=0),
    category TEXT, active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    customer_name TEXT NOT NULL,
    items_json JSONB NOT NULL,
    total_cents INTEGER NOT NULL CHECK (total_cents>=0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash','paypal','wero','credit')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL, object_type TEXT, object_id BIGINT, meta JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
  CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at);
  `);
}
async function seedAdmin(){
  const seed = process.env.SEED_ADMIN; if(!seed) return;
  const [username, ...rest] = seed.split(':'); const password = rest.join(':');
  if(!username || !password) return;
  const ex = await pool.query('SELECT 1 FROM users WHERE username=$1',[username]);
  if(ex.rowCount) return;
  const hash = await bcrypt.hash(password,10);
  await pool.query('INSERT INTO users (username,password_hash,role,first_name,last_name,avatar_emoji) VALUES ($1,$2,$3,$4,$5,$6)',
    [username, hash, 'superadmin', 'Super', 'Admin', '👑']);
  console.log('Seeded superadmin:', username);
}
ensureSchema().then(seedAdmin).catch(e=>{ console.error('schema error', e); process.exit(1); });

function signToken(u){ return jwt.sign({ id:u.id, username:u.username, role:u.role, avatar_emoji:u.avatar_emoji||null }, JWT_SECRET, { expiresIn:'12h' }); }
function auth(req,res,next){
  const h=req.headers.authorization;
  if(!h || !h.startsWith('Bearer ')) return res.status(401).json({ error:'Missing token' });
  try{ const p=jwt.verify(h.slice(7), JWT_SECRET); req.user=p; next(); }catch{ return res.status(401).json({ error:'Invalid token' }); }
}
const allow = (...roles)=> (req,res,next)=>{
  if(!req.user) return res.status(401).json({ error:'Unauthorized' });
  if(!roles.includes(req.user.role)) return res.status(403).json({ error:'Forbidden' });
  next();
};
async function log(user_id, action, object_type=null, object_id=null, meta=null){
  try{ await pool.query('INSERT INTO audit_logs (user_id,action,object_type,object_id,meta) VALUES ($1,$2,$3,$4,$5)',
    [user_id, action, object_type, object_id, meta?JSON.stringify(meta):null]); }catch(e){}
}

// Auth
app.post('/api/auth/login', async (req,res)=>{
  const { username, password } = req.body||{};
  if(!username || !password) return res.status(400).json({ error:'username/password required' });
  const r = await pool.query('SELECT id,username,password_hash,role,avatar_emoji FROM users WHERE username=$1',[username]);
  if(!r.rowCount) return res.status(401).json({ error:'Invalid credentials' });
  const u=r.rows[0]; const ok=await bcrypt.compare(password, u.password_hash);
  if(!ok) return res.status(401).json({ error:'Invalid credentials' });
  await log(u.id,'login','user',u.id,{ip:req.ip});
  res.json({ token: signToken(u), user: { id:u.id, username:u.username, role:u.role, avatar_emoji:u.avatar_emoji } });
});

// Users
app.get('/api/admin/users', auth, allow('superadmin'), async (req,res)=>{
  const r = await pool.query('SELECT id,username,role,first_name,last_name,email,avatar_emoji,created_at FROM users ORDER BY created_at DESC');
  res.json(r.rows);
});
app.post('/api/admin/users', auth, allow('superadmin'), async (req,res)=>{
  const { username, password, role, first_name, last_name, email, avatar_emoji } = req.body||{};
  if(!username || !password || !['superadmin','cashier','viewer'].includes(role)) return res.status(400).json({ error:'Invalid payload' });
  const hash = await bcrypt.hash(password,10);
  const r = await pool.query('INSERT INTO users (username,password_hash,role,first_name,last_name,email,avatar_emoji) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id,username,role,first_name,last_name,email,avatar_emoji',
    [username, hash, role, first_name||null, last_name||null, email||null, avatar_emoji||null]);
  await log(req.user.id,'create_user','user',r.rows[0].id,{username,role});
  res.json(r.rows[0]);
});
app.put('/api/admin/users/:id', auth, allow('superadmin'), async (req,res)=>{
  const id = Number(req.params.id);
  const { role, first_name, last_name, email, password, avatar_emoji } = req.body||{};
  if(password){
    const hash = await bcrypt.hash(password,10);
    const r = await pool.query('UPDATE users SET role=$1, first_name=$2, last_name=$3, email=$4, password_hash=$5, avatar_emoji=$6 WHERE id=$7 RETURNING id,username,role,first_name,last_name,email,avatar_emoji',
      [role, first_name||null, last_name||null, email||null, hash, avatar_emoji||null, id]);
    await log(req.user.id,'update_user','user',id,{role,email}); return res.json(r.rows[0]);
  }else{
    const r = await pool.query('UPDATE users SET role=$1, first_name=$2, last_name=$3, email=$4, avatar_emoji=$5 WHERE id=$6 RETURNING id,username,role,first_name,last_name,email,avatar_emoji',
      [role, first_name||null, last_name||null, email||null, avatar_emoji||null, id]);
    await log(req.user.id,'update_user','user',id,{role,email}); return res.json(r.rows[0]);
  }
});
app.delete('/api/admin/users/:id', auth, allow('superadmin'), async (req,res)=>{
  const id = Number(req.params.id);
  await pool.query('DELETE FROM users WHERE id=$1',[id]);
  await log(req.user.id,'delete_user','user',id,null);
  res.json({ ok:true });
});

// Products
app.get('/api/products', auth, allow('superadmin','cashier','viewer'), async (req,res)=>{
  const r = await pool.query('SELECT id,name,price_cents,category,active FROM products WHERE active=true ORDER BY category NULLS LAST, name');
  res.json(r.rows);
});
app.get('/api/admin/products', auth, allow('superadmin'), async (req,res)=>{
  const r = await pool.query('SELECT id,name,price_cents,category,active FROM products ORDER BY name');
  res.json(r.rows);
});
app.post('/api/admin/products', auth, allow('superadmin'), async (req,res)=>{
  const { name, price_cents, category, active } = req.body||{};
  if(!name || typeof price_cents!=='number') return res.status(400).json({ error:'Invalid payload' });
  const r = await pool.query('INSERT INTO products (name,price_cents,category,active) VALUES ($1,$2,$3,$4) RETURNING id,name,price_cents,category,active',
    [name, price_cents, category||null, active!==false]);
  await log(req.user.id,'create_product','product',r.rows[0].id,{name});
  res.json(r.rows[0]);
});
app.put('/api/admin/products/:id', auth, allow('superadmin'), async (req,res)=>{
  const id = Number(req.params.id);
  const { name, price_cents, category, active } = req.body||{};
  const r = await pool.query('UPDATE products SET name=$1, price_cents=$2, category=$3, active=$4 WHERE id=$5 RETURNING id,name,price_cents,category,active',
    [name, price_cents, category||null, active!==false, id]);
  await log(req.user.id,'update_product','product',id,{name});
  res.json(r.rows[0]);
});
app.delete('/api/admin/products/:id', auth, allow('superadmin'), async (req,res)=>{
  const id = Number(req.params.id);
  await pool.query('DELETE FROM products WHERE id=$1',[id]);
  await log(req.user.id,'delete_product','product',id,null);
  res.json({ ok:true });
});

// Orders & Summary
app.post('/api/orders', auth, allow('superadmin','cashier'), async (req,res)=>{
  const { customer_name, items, payment_method } = req.body||{};
  if(!customer_name || !Array.isArray(items) || !items.length) return res.status(400).json({ error:'Nom client & items requis' });
  if(!['cash','paypal','wero','credit'].includes(payment_method)) return res.status(400).json({ error:'Moyen invalide' });
  let total=0; const clean = items.map(it=>{
    const name=String(it.name||'').trim(); const qty=Math.max(1, parseInt(it.qty||1));
    const unit_cents=Math.max(0, Math.round(Number(it.unit_cents||0)));
    total += qty*unit_cents; return { name, qty, unit_cents };
  });
  const r = await pool.query('INSERT INTO orders (customer_name,items_json,total_cents,payment_method) VALUES ($1,$2,$3,$4) RETURNING id,total_cents',
    [customer_name.trim(), JSON.stringify(clean), total, payment_method]);
  await log(req.user.id,'create','order',r.rows[0].id,{customer_name});
  res.json(r.rows[0]);
});
app.get('/api/orders', auth, allow('superadmin','cashier','viewer'), async (req,res)=>{
  const day = (req.query.date) || new Date().toISOString().slice(0,10);
  const r = await pool.query(`SELECT id,customer_name,items_json,total_cents,payment_method,created_at
                              FROM orders WHERE created_at >= $1::date AND created_at < ($1::date + INTERVAL '1 day')
                              ORDER BY created_at ASC`, [day]);
  res.json(r.rows.map(x=>({id:x.id,customer_name:x.customer_name,items:x.items_json,total_cents:x.total_cents,payment_method:x.payment_method,created_at:x.created_at})));
});
app.get('/api/summary', auth, allow('superadmin','cashier','viewer'), async (req,res)=>{
  const day = (req.query.date) || new Date().toISOString().slice(0,10);
  const r = await pool.query(`SELECT payment_method, SUM(total_cents) sum_cents FROM orders
                              WHERE created_at >= $1::date AND created_at < ($1::date + INTERVAL '1 day')
                              GROUP BY payment_method`, [day]);
  let m={cash:0,paypal:0,wero:0,credit:0}, total_all=0;
  r.rows.forEach(row=>{ m[row.payment_method]=Number(row.sum_cents); total_all+=Number(row.sum_cents); });
  const total_collected = m.cash+m.paypal+m.wero;
  res.json({ date:day, totals_cents:{...m, total_collected, total_all} });
});

// Audit export Excel
app.get('/api/audit/export.xlsx', auth, allow('superadmin'), async (req,res)=>{
  const { from, to } = req.query;
  const where=[]; const params=[];
  if(from){ params.push(from); where.push(`a.created_at >= $${params.length}::timestamptz`); }
  if(to){ params.push(to); where.push(`a.created_at <= $${params.length}::timestamptz`); }
  const q = `SELECT a.id, a.user_id, u.username, a.action, a.object_type, a.object_id, a.meta, a.created_at
             FROM audit_logs a LEFT JOIN users u ON a.user_id=u.id
             ${where.length? 'WHERE '+where.join(' AND '):''}
             ORDER BY a.created_at DESC`;
  const r = await pool.query(q, params);
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet('Audit');
  ws.columns = [
    { header:'ID', key:'id', width:8 },
    { header:'Date', key:'created_at', width:20 },
    { header:'Utilisateur', key:'username', width:18 },
    { header:'Action', key:'action', width:18 },
    { header:'Objet', key:'object', width:18 },
    { header:'Meta', key:'meta', width:60 },
  ];
  r.rows.forEach(x=> ws.addRow({ id:x.id, created_at:x.created_at, username:x.username||'', action:x.action||'', object:`${x.object_type||''}#${x.object_id||''}`, meta: JSON.stringify(x.meta||{}) }));
  res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition','attachment; filename="audit.xlsx"');
  await wb.xlsx.write(res); res.end();
});






*/









//const passport = require('passport');

const app = express();

//require('./config/passport')(passport)
//app.use(passport.initialize());

app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '10mb' }));

app.get("/", (req,res)=>{
    res.send("Le monde chico et tout ce qu'il ya dedans")
}) 

app.use("/api/v1", cors.corsWithOptions, require('./routes'))

app.listen(config.port, ()=> {
    console.log(`Listening on port ${config.port}`)
});