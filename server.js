// server.js - Nezaket App Güvenli Middleware
// SON GÜNCELLEME: Fiyat Güvenliği Eklendi ✅

require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();

// Tüm isteklere izin ver (Mobil uygulama rahat erişsin)
app.use(cors());
app.use(express.json());

// --- AYARLAR (.env dosyasından gelir) ---
const WC_URL = process.env.WC_URL; 
const WC_KEY = process.env.WC_CONSUMER_KEY;
const WC_SECRET = process.env.WC_CONSUMER_SECRET;

// WooCommerce API Bağlantısı
const wcApi = axios.create({
    baseURL: `${WC_URL}/wp-json/wc/v3`,
    params: {
        consumer_key: WC_KEY,
        consumer_secret: WC_SECRET
    }
});

// --- LOGGER (İstekleri Terminalde/Loglarda Gör) ---
app.use((req, res, next) => {
    console.log(`📡 [İSTEK]: ${req.method} ${req.originalUrl}`);
    next();
});

// =============================================================
//  TEST İÇİN ANASAYFA
// =============================================================
app.get('/', (req, res) => {
    res.send('✅ Nezaket Middleware Sunucusu Çalışıyor! Güvendesiniz.');
});

// =============================================================
//  1. ÜRÜNLER & KATEGORİLER
// =============================================================

// Ürünleri Getir
app.get('/api/products', async (req, res) => {
    try {
        // Mobilden gelen parametreleri (per_page, timestamp vb.) iletiyoruz
        const response = await wcApi.get('/products', { params: req.query });
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ürün Çekme Hatası:", error.message);
        res.status(500).json({ error: "Ürünler alınamadı." });
    }
});

// Admin: Ürün Ekleme
app.post('/api/products', async (req, res) => {
    try {
        const response = await wcApi.post('/products', req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ürün Ekleme Hatası:", error.response?.data || error.message);
        res.status(500).json({ error: "Ürün eklenemedi." });
    }
});

// Admin: Ürün Güncelleme
app.put('/api/products/:id', async (req, res) => {
    try {
        const response = await wcApi.put(`/products/${req.params.id}`, req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ürün Güncelleme Hatası:", error.message);
        res.status(500).json({ error: "Ürün güncellenemedi." });
    }
});

// Admin: Ürün Silme
app.delete('/api/products/:id', async (req, res) => {
    try {
        const response = await wcApi.delete(`/products/${req.params.id}`, { params: { force: true } });
        res.json(response.data);
    } catch (error) {
        console.error("❌ Ürün Silme Hatası:", error.message);
        res.status(500).json({ error: "Ürün silinemedi." });
    }
});

// =============================================================
//  2. SİPARİŞ YÖNETİMİ (GÜVENLİK GÜNCELLEMESİ YAPILDI ✅)
// =============================================================

// Sipariş Oluştur
app.post('/api/orders', async (req, res) => {
    try {
        const incomingOrder = req.body;
        console.log(`🛒 Sipariş İsteği Geldi: ${incomingOrder.billing?.first_name}`);

        // --- GÜVENLİK DUVARI ---
        // Telefondan gelen fiyat bilgisini (varsa) ÇÖPE ATIYORUZ.
        // Sadece hangi üründen kaç tane istendiğini alıyoruz.
        // Fiyatı WooCommerce kendi veritabanından çekip hesaplayacak.
        
        const secureLineItems = incomingOrder.line_items.map(item => ({
            product_id: item.product_id || item.variation_id || item.id,
            quantity: item.quantity,
            variation_id: item.variation_id,
            meta_data: item.meta_data || [] // Seçenekler, notlar vb.
            // DİKKAT: 'total', 'subtotal', 'price' alanlarını almıyoruz!
        }));

        // Temizlenmiş Paket
        const securePayload = {
            payment_method: incomingOrder.payment_method,
            payment_method_title: incomingOrder.payment_method_title,
            set_paid: incomingOrder.set_paid,
            customer_id: incomingOrder.customer_id,
            billing: incomingOrder.billing,
            shipping: incomingOrder.shipping,
            line_items: secureLineItems, // Fiyatsız, sadece adetli liste
            customer_note: incomingOrder.customer_note,
            meta_data: incomingOrder.meta_data
        };

        // Güvenli paketi WooCommerce'e gönder
        const response = await wcApi.post('/orders', securePayload);
        
        console.log(`✅ Sipariş Başarıyla Oluşturuldu ID: ${response.data.id}`);
        res.json(response.data);

    } catch (error) {
        console.error("❌ Sipariş Hatası:", error.response?.data?.message || error.message);
        res.status(500).json({ error: "Sipariş oluşturulamadı." });
    }
});

// Sipariş Güncelleme (Kurye Durumu vb.)
app.put('/api/orders/:id', async (req, res) => {
    try {
        console.log(`🚚 Sipariş Güncelleniyor ID: ${req.params.id} -> Durum: ${req.body.status}`);
        const response = await wcApi.put(`/orders/${req.params.id}`, req.body);
        res.json(response.data);
    } catch (error) {
        console.error("❌ Sipariş Update Hatası:", error.message);
        res.status(500).json({ error: "Güncelleme başarısız." });
    }
});

// =============================================================
//  3. MÜŞTERİ İŞLEMLERİ
// =============================================================

// Müşteri Kaydı (Register)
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

// =============================================================
//  SUNUCUYU BAŞLAT
// =============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 NEZAKET MIDDLEWARE ÇALIŞIYOR (Port: ${PORT})`);
});