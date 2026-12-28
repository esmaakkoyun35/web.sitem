# Benim Dijital Dünyam — Esma Akkoyun

Python ve **Flask** altyapısıyla geliştirilen, mor ve lila tonlara sahip kişisel dijital günlük, fotoğraf galerisi, interaktif gezi haritası ve portföy sitesi.

## Spyder 6 ile Nasıl Çalıştırılır?

1. **Spyder 6'yı aç.**
2. Eğer ortamında `Flask` kurulu değilse Spyder 6'nın **IPython konsoluna** şu komutu yazıp Enter'a bas:
   ```python
   %pip install flask
   ```
3. Üst menüden `Dosya > Aç` diyerek bu klasördeki **`app.py`** dosyasını aç.
4. Klavyeden **`F5`** tuşuna (veya üstteki yeşil **Çalıştır** düğmesine) bas.
5. Tarayıcın birkaç saniye içinde otomatik olarak **`http://127.0.0.1:5000`** adresini açacaktır!
   *(5000 portu doluysa uygulama otomatik olarak 5001, 5002... portunu seçer ve konsolda yazar.)*
6. Siteyi kapatmak istediğinde IPython konsolunun sağ üstündeki kırmızı **Stop / Interrupt** düğmesine basman yeterli.

> **Not:** `app.py`, Spyder 6 IPython konsolunda hata vermemesi için `use_reloader=False` ve `debug=False` ayarlarıyla güvenli şekilde çalışacak biçimde hazırlanmıştır.

## Kendi Fotoğraflarını ve Yeni Gezi Anılarını Nasıl Eklersin?

- **Fotoğraf Ekleme:** Sağ üstteki **"+ Anı Ekle"** düğmesine, sağ alttaki mor **"+"** butonuna veya **Fotoğraf Galerim** içindeki **"Kendi Fotoğrafını Ekle"** kartına tıkla. Fotoğrafını sürükleyip bırakabilir ya da seçebilirsin. Yüklenen fotoğraflar `static/uploads/` klasörüne kaydedilir.
- **Yeni Gezi Anısı Ekleme:** **Keşfettiğim Yerler** bölümündeki **"Yeni Gezi Anısı Ekle"** düğmesini kullanabilir veya harita üzerinde boş bir yere **çift tıklayarak** koordinatı otomatik seçebilirsin.
- **Mevcut Şehir Anısını Düzenleme:** Haritadan bir şehre tıkla ve sağdaki anı kartındaki **"Anıyı Düzenle"** düğmesini kullan.
- **İç Dünya Notu, Etkinlik & Proje Ekleme:** İlgili bölümlerdeki **"+ Not Ekle"**, **"+ Etkinlik Ekle"** ve **"+ Proje Ekle"** düğmeleriyle dilediğin kadar içerik ekleyebilirsin.
- **Başlangıç (İlham) Görselleri:** Galerideki ilk 5 görsel `İlham Görseli` etiketiyle gelir; kendi fotoğraflarını yükledikten sonra istersen üzerine tıklayıp **"Bu Fotoğrafı Kaldır"** diyebilirsin.

## Klasör Yapısı

```text
benim-dijital-dunyam/
├── app.py                  # Ana Flask uygulaması (Spyder 6 uyumlu)
├── requirements.txt        # Gerekli tek paket: Flask
├── data/
│   └── diary_data.json     # Eklediğin tüm anılar, notlar, projeler burada saklanır
├── static/
│   ├── css/style.css       # Mor & lila tasarım sistemi ve animasyonlar
│   ├── js/main.js          # İnteraktif harita, lightbox, filtreler ve canlı kayıt
│   ├── images/             # Başlangıç estetik görselleri
│   └── uploads/            # Senin yüklediğin kendi fotoğrafların
└── templates/
    ├── base.html
    ├── index.html
    └── partials/modals.html
```

## Yedekleme İpucu

Eklediğin tüm içerikleri ve fotoğrafları yedeklemek için yalnızca şu iki klasörü kopyalaman yeterli:
- `data/diary_data.json`
- `static/uploads/`
