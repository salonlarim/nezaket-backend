// server.js - Nezaket App Güvenli Middleware
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();

// Tüm isteklere izin ver
app.use(cors());
app.use(express.json());

// --- AYARLAR ---
const WC_URL = process.env.WC_URL; 
const WC_KEY = process.env.WC_CONSUMER_KEY;
const WC_SECRET = process.env.WC_CONSUMER_SECRET;

const wcApi = axios.create({
    baseURL: `${WC_URL}/wp-json/wc/v3`,
    params: {
        consumer_key: WC_KEY,
        consumer_secret: WC_SECRET
    }
});

app.use((req, res, next) => {
    console.log(`📡 [İSTEK]: ${req.method} ${req.originalUrl}`);
    next();
});

// =============================================================
//  !!! YENİ EKLENEN KISIM: TEST İÇİN ANASAYFA !!!
// =============================================================
app.get('/', (req, res) => {
    res.send('✅ Nezaket Middleware Sunucusu Çalışıyor! Güvendesiniz.');
});

// ... GERİSİ SENİN ATTIĞIN KODLA AYNI ...

// Ürünleri Getir
app.get('/api/products', async (req, res) => {
    try {
        const response = await wcApi.get('/products', { params: req.query });
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ürün Hatası:", error.message);
        res.status(500).json({ error: "Ürünler alınamadı." });
    }
});

// Admin: Ürün Ekleme
app.post('/api/products', async (req, res) => {
    try {
        const response = await wcApi.post('/products', req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ekleme Hatası:", error.message);
        res.status(500).json({ error: "Ürün eklenemedi." });
    }
});

// Admin: Ürün Güncelleme
app.put('/api/products/:id', async (req, res) => {
    try {
        const response = await wcApi.put(`/products/${req.params.id}`, req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Güncelleme Hatası:", error.message);
        res.status(500).json({ error: "Güncelleme başarısız." });
    }
});

// Admin: Ürün Silme
app.delete('/api/products/:id', async (req, res) => {
    try {
        const response = await wcApi.delete(`/products/${req.params.id}`, { params: { force: true } });
        res.json(response.data);
    } catch (error) {
        console.error("❌ Silme Hatası:", error.message);
        res.status(500).json({ error: "Silinemedi." });
    }
});

// Sipariş Oluştur
app.post('/api/orders', async (req, res) => {
    try {
        // Not: Fiyat güvenlik kontrolü sonraki aşamada buraya eklenecek.
        // Şimdilik 1. Aşama (Anahtar Gizleme) için bu yeterli.
        console.log(`🛒 Sipariş: ${req.body.billing?.first_name}`);
        const response = await wcApi.post('/orders', req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Sipariş Hatası:", error.response?.data?.message || error.message);
        res.status(500).json({ error: "Sipariş oluşturulamadı." });
    }
});

// Sipariş Güncelleme
app.put('/api/orders/:id', async (req, res) => {
    try {
        console.log(`🚚 Sipariş Update ID: ${req.params.id}`);
        const response = await wcApi.put(`/orders/${req.params.id}`, req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Update Hatası:", error.message);
        res.status(500).json({ error: "Güncelleme başarısız." });
    }
});

// Müşteri Kaydı
app.post('/api/customers', async (req, res) => {
    try {
        const response = await wcApi.post('/customers', req.body);
        res.json(response.data);
    } catch (error) {
        const msg = error.response?.data?.message || "Kayıt başarısız.";
        console.error("❌ Kayıt Hatası:", msg);
        res.status(400).json({ message: msg });
    }
});

// SUNUCUYU BAŞLAT
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 NEZAKET MIDDLEWARE ÇALIŞIYOR (Port: ${PORT})\n`);
});