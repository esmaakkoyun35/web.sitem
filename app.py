# -*- coding: utf-8 -*-
"""
Benim Dijital Dünyam — Esma Akkoyun
Kişisel dijital günlük, seyahat haritası, fotoğraf galerisi ve portföy uygulaması.

Spyder 6'da çalıştırmak için:
    1. Bu dosyayı (app.py) Spyder 6 editöründe açın.
    2. F5 tuşuna veya yeşil "Çalıştır (Run)" düğmesine basın.
    3. Tarayıcınız otomatik olarak http://127.0.0.1:5000 adresini açacaktır.
    4. Durdurmak için IPython konsolundaki kırmızı kare (Interrupt/Stop) düğmesine basın.
"""

from __future__ import annotations

import json
import os
import socket
import sys
import threading
import uuid
import webbrowser
from copy import deepcopy
from datetime import datetime
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, render_template, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_FILE = DATA_DIR / "diary_data.json"
UPLOAD_DIR = BASE_DIR / "static" / "uploads"

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "gif"}
MAX_UPLOAD_MB = 16

app = Flask(
    __name__,
    template_folder=str(BASE_DIR / "templates"),
    static_folder=str(BASE_DIR / "static"),
)
app.config["MAX_CONTENT_LENGTH"] = MAX_UPLOAD_MB * 1024 * 1024
if hasattr(app, "json") and hasattr(app.json, "ensure_ascii"):
    app.json.ensure_ascii = False
else:
    app.config["JSON_AS_ASCII"] = False

DATA_LOCK = threading.Lock()


def ensure_directories() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (BASE_DIR / "static" / "images").mkdir(parents=True, exist_ok=True)


def default_seed_data() -> dict[str, Any]:
    """data/diary_data.json bulunamazsa oluşturulacak varsayılan başlangıç verisi."""
    return {
        "profile": {
            "site_title": "Benim Dijital Dünyam",
            "name": "Esma Akkoyun",
            "role": "1. Sınıf Yazılım Mühendisliği Öğrencisi",
            "zodiac": "Balık Burcu",
            "tagline": "Kod yazarken mantığım, deklanşöre basarken kalbim konuşur.",
            "hero_bio": (
                "Merhaba, ben Esma! Yazılım dünyasına yeni adım atan meraklı bir mühendis adayı, "
                "yeni şehirlerin ışığını yakalamayı seven bir fotoğraf tutkunu ve hayallerinin peşinden "
                "yürüyen bir Balık burcuyum. Burası benim küçük ama kalabalık iç dünyam."
            ),
            "about_paragraphs": [
                "Hayatı keşfetmeyi, yeni şeyler öğrenmeyi ve kendime her gün yeni bir şey katmayı seven biriyim. Teknolojiye duyduğum merakla yazılım dünyasında kendimi geliştirirken, fotoğrafçılık ve seyahat sayesinde farklı yerleri, kültürleri ve hikâyeleri keşfetmeyi seviyorum. Benim için her yeni deneyim, yeni bir başlangıç ve unutulmaz bir anı demek.",
                "Birinci sınıf Yazılım Mühendisliği öğrencisiyim. Aynı hafta içinde bir algoritmayı çözmeye çalışabilir, motosiklet ve bisiklet rotaları hayal edebilir, müzik eşliğinde halay çekip dans edebilir ya da gün batımında tek bir kareyi yakalamak için durup bekleyebilirim.",
                "Yeni kültürler tanımak, farklı şehirlerin sokaklarını adımlamak ve gönüllü çalışmalarla insanlara dokunmak bana hem ilham hem de yön veriyor. Bu dijital dünyada ilgi alanlarımı, deneyimlerimi ve öğrenme yolculuğumu bir araya getiriyorum."
            ],
            "quick_facts": [
                {"label": "Bölüm", "value": "Yazılım Mühendisliği · 1. Sınıf"},
                {"label": "Burç", "value": "Balık · Hayalperest & Sezgisel"},
                {"label": "Tutku", "value": "Fotoğrafçılık, Seyahat & Teknoloji"},
                {"label": "Rota", "value": "13 Şehir · 6 Dünya Hayali"}
            ]
        },
        "pisces": {
            "quote": "Hayal gücü geniş, duygularıyla yaşayan ve küçük detaylarda büyük anlamlar bulan bir Balık burcuyum.",
            "element": "Su · 19 Şubat – 20 Mart",
            "ruling_mood": "Hayal Gücü · Empati · Estetik",
            "traits": [
                {
                    "title": "Sezgisel & Derin",
                    "description": "Bir mekânın havasını, bir şarkının sakladığı duyguyu ve insanların söyleyemediklerini ilk anda hissederim."
                },
                {
                    "title": "Hayalperest Ama Üretken",
                    "description": "Hayallerimi yalnızca gökyüzünde bırakmam; fotoğraf karelerine, defter sayfalarına ve kod satırlarına taşırım."
                },
                {
                    "title": "Empati Kurabilen",
                    "description": "Farklı hikâyeleri dinlemekten, gönüllü çalışmalarda yer almaktan ve yeni bakış açıları keşfetmekten beslenirim."
                },
                {
                    "title": "Estetik Arayışında",
                    "description": "Mor bir gün batımı, eski bir sokak lambası ya da temiz bir arayüz tasarımı; güzelliğin her hâli beni mutlu eder."
                }
            ],
            "notes": [
                {
                    "id": "pnote-1",
                    "mood": "Hayalperest",
                    "date": "2026-12-18",
                    "title": "Gece yarısı ve yıldızlar",
                    "content": "Kod yazarken arka planda yağmur sesi açtığımda hem odaklanıyorum hem de zihnim yeni yolculuklar kuruyor."
                },
                {
                    "id": "pnote-2",
                    "mood": "İlham Dolu",
                    "date": "2026-12-09",
                    "title": "Küçük detayların büyüsü",
                    "content": "Bazen en güzel fotoğraf anı, hiç planlamadığın bir ara sokakta ışığın tam doğru açıdan düştüğü o üç saniye."
                },
                {
                    "id": "pnote-3",
                    "mood": "Huzurlu",
                    "date": "2026-11-27",
                    "title": "Kendime bir not",
                    "content": "Acele etmene gerek yok. Öğrendiğin her şey, tanıdığın her şehir ve tanıştığın her insan seni tam olman gereken yere taşıyor."
                }
            ]
        },
        "interests": [
            {
                "id": "int-photo",
                "name": "Fotoğrafçılık",
                "icon": "camera",
                "accent": "amethyst",
                "tagline": "Anları zamana karşı saklama sanatı",
                "description": "Işığın, gölgenin ve doğal duyguların peşindeyim. Şehir sokakları, gün batımları ve spontane portreler en sevdiğim kareler."
            },
            {
                "id": "int-moto",
                "name": "Motosiklet",
                "icon": "bike-moto",
                "accent": "plum",
                "tagline": "Rüzgârla yarışan özgürlük hissi",
                "description": "Açık yolun verdiği özgürlük, odaklanma ve denge duygusu bana müthiş bir enerji veriyor."
            },
            {
                "id": "int-horse",
                "name": "Binicilik",
                "icon": "horse",
                "accent": "lilac",
                "tagline": "Doğayla sessiz ve güçlü bir bağ",
                "description": "Atlarla kurulan güven, ritim ve dinginlik; kalabalık günlerden sonra ruhumu en çok tazeleyen deneyimlerden biri."
            },
            {
                "id": "int-ski",
                "name": "Kayak",
                "icon": "ski",
                "accent": "indigo",
                "tagline": "Bembeyaz zirvelerde adrenalin",
                "description": "Soğuk dağ havası, hız ve dengenin birleşimi... İsviçre Alpleri'nde kayak yapmak en güzel hayallerimden."
            },
            {
                "id": "int-bicycle",
                "name": "Bisiklet",
                "icon": "bicycle",
                "accent": "lavender",
                "tagline": "Yavaş keşfetmenin en keyifli yolu",
                "description": "Şehri kendi tempomda gezmek, kulaklığımı takıp yeni sokaklardan geçmek bana iyi geliyor."
            },
            {
                "id": "int-music",
                "name": "Müzik",
                "icon": "music",
                "accent": "rose",
                "tagline": "Her anımın görünmez arka planı",
                "description": "Kod yazarken, yolculuğa çıkarken ya da hayal kurarken mutlaka ruh hâlime eşlik eden bir çalma listem vardır."
            },
            {
                "id": "int-dance",
                "name": "Dans & Halay",
                "icon": "dance",
                "accent": "orchid",
                "tagline": "Halay çekmek, eğlenmek ve anın tadını çıkarmak",
                "description": "Kelimeye sığmayan enerjiyi ritimle dışa vurmak, halay çekmek ve anın neşesini paylaşmak bana müthiş iyi geliyor."
            },
            {
                "id": "int-travel",
                "name": "Seyahat",
                "icon": "compass",
                "accent": "violet",
                "tagline": "Yeni şehirler ve kültürler keşfetmek",
                "description": "Farklı coğrafyalar, yerel kültürler ve yeni hikâyeler... Haritada işaretlediğim her yer beni biraz daha büyütüyor."
            },
            {
                "id": "int-software",
                "name": "Yazılım",
                "icon": "code",
                "accent": "deep",
                "tagline": "Yazılım ve teknoloji dünyasını öğrenmek",
                "description": "Bir problemi analiz edip yaratıcı bir çözüm üretmek ve bu site gibi kişisel dünyalar inşa etmek beni çok mutlu ediyor."
            },
            {
                "id": "int-lang",
                "name": "Yeni Diller",
                "icon": "language",
                "accent": "lavender",
                "tagline": "Her yeni dil yeni bir pencere",
                "description": "Farklı diller öğrenerek dünyadaki insanlarla ve kültürlerle daha derin bağlar kurmayı hedefliyorum."
            },
            {
                "id": "int-target",
                "name": "Poligon",
                "icon": "target",
                "accent": "plum",
                "tagline": "Hedef odaklı aktiviteler ve konsantrasyon",
                "description": "Nefes kontrolü, odaklanma ve denge gerektiren poligon deneyimi bana hem disiplin hem heyecan katıyor."
            },
            {
                "id": "int-friends",
                "name": "Dostluklar",
                "icon": "friends",
                "accent": "rose",
                "tagline": "Yeni insanlarla tanışmak ve güzel bağlar kurmak",
                "description": "Her yeni sohbet, yeni bir bakış açısı ve güzel dostluklar demek. Birlikte gülmeyi ve üretmeyi seviyorum."
            }
        ],
        "places": [
            {
                "id": "city-kahramanmaras",
                "name": "Kahramanmaraş",
                "region": "Akdeniz",
                "lat": 37.5753,
                "lng": 36.9228,
                "date": "Anı Defterimden",
                "mood": "Sıcak & Samimi",
                "highlight": "Kültürü, doğası ve kendine özgü dokusu",
                "note": "Tarihi dokusu ve güçlü kültürüyle keşfetmekten keyif aldığım duraklardan biri. Buraya ait kendi fotoğraflarımı ve yeni notlarımı ekleyeceğim.",
                "photo": "/static/images/gallery-travel.jpg",
                "custom": False
            },
            {
                "id": "city-gaziantep",
                "name": "Gaziantep",
                "region": "Güneydoğu Anadolu",
                "lat": 37.0662,
                "lng": 37.3833,
                "date": "Anı Defterimden",
                "mood": "Canlı & Renkli",
                "highlight": "Tarihi sokaklar, mutfak kültürü ve enerji",
                "note": "Her sokağında ayrı bir renk ve hikâye saklı. Fotoğraf çekmek için ışığı ve dokusu çok ilham verici.",
                "photo": "/static/images/gallery-travel.jpg",
                "custom": False
            },
            {
                "id": "city-kilis",
                "name": "Kilis",
                "region": "Güneydoğu Anadolu",
                "lat": 36.7184,
                "lng": 37.1212,
                "date": "Anı Defterimden",
                "mood": "Sakin & İçten",
                "highlight": "Taş sokaklar ve samimi atmosfer",
                "note": "Küçük ama sıcak dokusuyla yolculuk rotamda özel bir yer tutan şehir.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-sanliurfa",
                "name": "Şanlıurfa",
                "region": "Güneydoğu Anadolu",
                "lat": 37.1591,
                "lng": 38.7969,
                "date": "Anı Defterimden",
                "mood": "Büyülü & Tarihi",
                "highlight": "Kadim tarih, gün batımı ve mistik atmosfer",
                "note": "Taş kemerler arasından süzülen akşam ışığı ve binlerce yıllık geçmişiyle hafızamda derin iz bırakan şehir.",
                "photo": "/static/images/gallery-travel.jpg",
                "custom": False
            },
            {
                "id": "city-osmaniye",
                "name": "Osmaniye",
                "region": "Akdeniz",
                "lat": 37.0742,
                "lng": 36.2476,
                "date": "Anı Defterimden",
                "mood": "Doğal & Ferah",
                "highlight": "Yeşil tepeler ve Akdeniz esintisi",
                "note": "Geçtiğim ve keşfettiğim güzel rotalardan biri; doğasıyla sakin bir nefes alanı.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-kayseri",
                "name": "Kayseri",
                "region": "İç Anadolu",
                "lat": 38.7312,
                "lng": 35.4787,
                "date": "Anı Defterimden",
                "mood": "Heyecanlı & Serin",
                "highlight": "Erciyes silüeti ve kayak hayalleri",
                "note": "Dağ manzarası ve kış atmosferiyle kayak tutkuma çok yakışan şehirlerden biri.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-ankara",
                "name": "Ankara",
                "region": "İç Anadolu",
                "lat": 39.9334,
                "lng": 32.8597,
                "date": "Anı Defterimden",
                "mood": "Dinamik & İlham Verici",
                "highlight": "Kültür, gençlik enerjisi ve başkent ruhu",
                "note": "Gençlik etkinlikleri, kültürel durakları ve düzenli şehir ritmiyle bana hep dinamizm katan şehir.",
                "photo": "/static/images/gallery-world.jpg",
                "custom": False
            },
            {
                "id": "city-kirikkale",
                "name": "Kırıkkale",
                "region": "İç Anadolu",
                "lat": 39.8468,
                "lng": 33.5153,
                "date": "Anı Defterimden",
                "mood": "Keşif Dolu",
                "highlight": "Anadolu yolları üzerindeki durak",
                "note": "Yol hikâyelerimde yer alan ve haritamda izini bıraktığım şehirlerden biri.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-kirsehir",
                "name": "Kırşehir",
                "region": "İç Anadolu",
                "lat": 39.1425,
                "lng": 34.1709,
                "date": "Anı Defterimden",
                "mood": "Huzurlu & Kültürel",
                "highlight": "Bozkırın ortasında sıcak kültür",
                "note": "Anadolu müziğinin ve misafirperverliğin hissedildiği anlamlı bir keşif noktası.",
                "photo": "/static/images/gallery-travel.jpg",
                "custom": False
            },
            {
                "id": "city-yozgat",
                "name": "Yozgat",
                "region": "İç Anadolu",
                "lat": 39.8181,
                "lng": 34.8147,
                "date": "Anı Defterimden",
                "mood": "Sakin & Nostaljik",
                "highlight": "Geniş gökyüzü ve sade güzellik",
                "note": "Sakin atmosferi ve yol boyunca uzanan manzaralarıyla hafızama kaydedilen bir diğer şehir.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-cankiri",
                "name": "Çankırı",
                "region": "İç Anadolu",
                "lat": 40.6013,
                "lng": 33.6134,
                "date": "Anı Defterimden",
                "mood": "Meraklı & Keyifli",
                "highlight": "Tarihi dokular ve keşif rotası",
                "note": "Haritadaki pinlerimden biri; her yeni şehir yeni bir anı sayfası demek.",
                "photo": "/static/images/gallery-travel.jpg",
                "custom": False
            },
            {
                "id": "city-bolu",
                "name": "Bolu",
                "region": "Karadeniz",
                "lat": 40.735,
                "lng": 31.6061,
                "date": "Anı Defterimden",
                "mood": "Büyülü & Huzurlu",
                "highlight": "Göller, çam ormanları ve sisli sabahlar",
                "note": "Doğanın en şiirsel hâllerinden biri. Fotoğraf makinesiyle saatlerce dolaşmak isteyeceğim bir huzur durağı.",
                "photo": "/static/images/gallery-nature.jpg",
                "custom": False
            },
            {
                "id": "city-kocaeli",
                "name": "Kocaeli (İzmit)",
                "region": "Marmara",
                "lat": 40.8533,
                "lng": 29.8815,
                "date": "Anı Defterimden",
                "mood": "Hareketli & Sahil",
                "highlight": "Deniz kıyısı, teknoloji ve ulaşım ağı",
                "note": "Hem doğa hem şehir enerjisini bir arada hissettiğim, Marmara rotamdaki özel duraklardan biri.",
                "photo": "/static/images/gallery-world.jpg",
                "custom": False
            }
        ],
        "dream_countries": [
            {
                "id": "country-france",
                "name": "Fransa",
                "city": "Paris & Lyon",
                "lat": 48.8566,
                "lng": 2.3522,
                "badge": "FR",
                "status": "Hayalim",
                "theme": "Sanat, Mimari & Romantizm",
                "note": "Paris'in mor gün batımında Seine kıyısında yürümek, müzeleri gezmek ve bol bol analog fotoğraf çekmek istiyorum.",
                "wishlist": "Eyfel gün batımı · Louvre · Montmartre sokakları"
            },
            {
                "id": "country-usa",
                "name": "Amerika",
                "city": "New York & San Francisco",
                "lat": 40.7128,
                "lng": -74.006,
                "badge": "US",
                "status": "Hayalim",
                "theme": "Teknoloji, Çeşitlilik & Enerji",
                "note": "Teknoloji dünyasının kalbini yerinde görmek, farklı kültürleri tek bir caddede deneyimlemek ve büyük hayallerime yakın olmak istiyorum.",
                "wishlist": "Silikon Vadisi · Central Park · Brooklyn Köprüsü"
            },
            {
                "id": "country-germany",
                "name": "Almanya",
                "city": "Münih & Berlin",
                "lat": 52.52,
                "lng": 13.405,
                "badge": "DE",
                "status": "Planlıyorum",
                "theme": "Mühendislik, Kültür & Düzen",
                "note": "Mühendislik kültürü, üniversite projeleri ve tarihi şehirleriyle hem eğitim hem keşif açısından çok merak ettiğim bir ülke.",
                "wishlist": "Erasmus hedefi · Berlin sokak sanatı · Bavyera doğası"
            },
            {
                "id": "country-italy",
                "name": "İtalya",
                "city": "Roma, Floransa & Venedik",
                "lat": 43.7696,
                "lng": 11.2558,
                "badge": "IT",
                "status": "Hayalim",
                "theme": "Estetik, Tarih & Yaşam Sevinci",
                "note": "Her köşesi tablo gibi görünen sokaklar, sıcak ışıklar ve sanat tarihinin canlı izleri... Tam bir fotoğrafçı cenneti!",
                "wishlist": "Floransa gün batımı · Kolezyum · Venedik kanalları"
            },
            {
                "id": "country-switzerland",
                "name": "İsviçre",
                "city": "Zürih & Zermatt",
                "lat": 46.8182,
                "lng": 8.2275,
                "badge": "CH",
                "status": "Hayalim",
                "theme": "Alpler, Kayak & Sonsuz Huzur",
                "note": "Karlı dağlarda kayak yapmak, panoramik tren yolculuklarına çıkmak ve ayna gibi göllerin kenarında sessizliği dinlemek istiyorum.",
                "wishlist": "Alp kayak pistleri · Glacier Express · Interlaken"
            },
            {
                "id": "country-japan",
                "name": "Japonya",
                "city": "Tokyo & Kyoto",
                "lat": 35.6762,
                "lng": 139.6503,
                "badge": "JP",
                "status": "Hayalim",
                "theme": "Gelenek, Gelecek & Estetik",
                "note": "Bir yanda ileri teknoloji, diğer yanda kiraz çiçekleri ve huzurlu tapınaklar... Ruhumun en çok merak ettiği uzak diyar.",
                "wishlist": "Sakura mevsimi · Kyoto sokakları · Tokyo geceleri"
            }
        ],
        "photos": [
            {
                "id": "photo-esma-1",
                "title": "Benim Fotoğrafım",
                "location": "Benim Dijital Dünyam",
                "date": "2026-12-22",
                "category": "Anılar",
                "caption": "Çünkü bazı anlar vardır ki kelimelerle anlatılmaz, sadece bir fotoğrafla yaşatılır.",
                "image": "/static/images/esma-fotograf.jpg",
                "sample": False
            },
            {
                "id": "photo-sample-1",
                "title": "Dijital Günlüğün İlk Sayfası",
                "location": "Çalışma Masam",
                "date": "2026-12-20",
                "category": "Günlük",
                "caption": "Kameram, defterim ve lavanta kokulu sessiz akşamlar... Yeni fikirlerin en sevdiğim başlangıcı.",
                "image": "/static/images/hero-diary.jpg",
                "sample": True
            },
            {
                "id": "photo-sample-2",
                "title": "Sisli Göl ve Lila Gün Batımı",
                "location": "Bolu · İlham Karesi",
                "date": "2026-11-12",
                "category": "Doğa",
                "caption": "Gölün durgun suyunda gökyüzünün lila ve gül tonlarına dönüşmesini izlemek gibi bir huzur...",
                "image": "/static/images/gallery-nature.jpg",
                "sample": True
            },
            {
                "id": "photo-sample-3",
                "title": "Taş Kemerlerde Akşam Işığı",
                "location": "Anadolu Yolu · İlham Karesi",
                "date": "2026-10-28",
                "category": "Seyahat",
                "caption": "Her yol yeni bir ışık, her durak saklanmaya değer başka bir hikâye getiriyor.",
                "image": "/static/images/gallery-travel.jpg",
                "sample": True
            },
            {
                "id": "photo-sample-4",
                "title": "Mor Salkımlı Hayal Sokaklar",
                "location": "Dünya Hayalim · İlham Karesi",
                "date": "2026-10-05",
                "category": "Şehir",
                "caption": "Bir gün kendi objektifimden Avrupa ve Japonya sokaklarını bu galeride biriktireceğim.",
                "image": "/static/images/gallery-world.jpg",
                "sample": True
            },
            {
                "id": "photo-sample-5",
                "title": "Balık Burcunun İç Dünyası",
                "location": "Hayal & Yıldızlar",
                "date": "2026-09-19",
                "category": "Anılar",
                "caption": "İçimdeki hayal dünyasını, sezgilerimi ve sakinliğimi anlatan özel bir illüstrasyon.",
                "image": "/static/images/pisces-world.jpg",
                "sample": True
            }
        ],
        "goals": [
            {
                "id": "goal-1",
                "phase": "01 · Şu An",
                "title": "Güçlü Yazılım Temeli",
                "description": "Python, algoritmalar, veri yapıları ve web geliştirme konularında sağlam bir temel oluşturup düzenli projeler üretmek.",
                "done": False
            },
            {
                "id": "goal-2",
                "phase": "02 · Yakın Gelecek",
                "title": "TÜBİTAK & Gerçek Hayat Projeleri",
                "description": "Topluma ve eğitime fayda sağlayan özgün yazılım projeleri geliştirerek araştırma kültürümü büyütmek.",
                "done": False
            },
            {
                "id": "goal-3",
                "phase": "03 · Üniversite Yılları",
                "title": "Uluslararası Deneyim & Staj",
                "description": "Yabancı dilimi geliştirip Erasmus veya uluslararası staj fırsatlarıyla farklı ülkelerde mühendislik deneyimi kazanmak.",
                "done": False
            },
            {
                "id": "goal-4",
                "phase": "04 · Büyük Hayal",
                "title": "İlham Veren Mühendis & Gezgin",
                "description": "Teknolojiyle değer üreten, dünyayı gezen, fotoğraf çekmeye ve gençlere ilham olmaya devam eden bir kariyer kurmak.",
                "done": False
            }
        ],
        "social": [
            {
                "id": "soc-1",
                "category": "Gençlik Meclisi",
                "title": "Aktif Gençlik Temsiliyeti",
                "period": "Aktif",
                "description": "Gençlerin fikirlerini duyurmak, ortak projeler üretmek ve şehre değer katan çalışmalarda sorumluluk almak bana ekip ruhunu ve liderliği öğretiyor.",
                "highlight": "İletişim · Ekip Çalışması · Organizasyon"
            },
            {
                "id": "soc-2",
                "category": "Gönüllülük",
                "title": "Toplumsal Katkı & Dayanışma",
                "period": "Sürekli",
                "description": "Birlikte üretmenin, paylaşmanın ve bir başkasının yüzünde tebessüm bırakmanın en gerçek başarı olduğuna inanıyorum.",
                "highlight": "Empati · Sosyal Sorumluluk · Dayanışma"
            },
            {
                "id": "soc-3",
                "category": "Etkinlikler",
                "title": "Teknoloji, Kültür & Topluluk Buluşmaları",
                "period": "Devam Ediyor",
                "description": "Söyleşilere, atölyelere ve kültür etkinliklerine katılarak yeni insanlarla tanışmayı, ufkumu genişletmeyi ve notlar almayı seviyorum.",
                "highlight": "Merak · Ağ Kurma · Sürekli Öğrenme"
            }
        ],
        "projects": [
            {
                "id": "proj-1",
                "category": "Yazılım",
                "status": "Yayında",
                "title": "Benim Dijital Dünyam",
                "description": "Python ve Flask altyapısıyla geliştirdiğim; fotoğraf galerisi, interaktif Türkiye & dünya haritası ve kişisel günlük modüllerine sahip yaşayan web sitem.",
                "tags": ["Python", "Flask", "HTML/CSS", "JavaScript", "Leaflet"],
                "year": "2026"
            },
            {
                "id": "proj-2",
                "category": "TÜBİTAK",
                "status": "Geliştiriliyor",
                "title": "TÜBİTAK Araştırma & Teknoloji Çalışmam",
                "description": "Gerçek bir probleme yenilikçi ve uygulanabilir bir mühendislik çözümü sunmayı hedefleyen TÜBİTAK proje sürecim. Detayları ve yeni çıktıları buradan paylaşacağım.",
                "tags": ["TÜBİTAK", "Araştırma", "Algoritma", "Problem Çözme"],
                "year": "2026"
            },
            {
                "id": "proj-3",
                "category": "Yazılım",
                "status": "Planlanıyor",
                "title": "Seyahat & Fotoğraf Günlüğü Arşivi",
                "description": "Gezdiğim şehirlerden aldığım fotoğrafları etiketleme, rota çizme ve anı kartlarına dönüştürme üzerine geliştireceğim yeni modül.",
                "tags": ["Python", "JSON", "Görsel Arşiv", "UI/UX"],
                "year": "2027"
            }
        ],
        "music": default_music_data(),
        "guestbook": default_guestbook_data(),
        "fun_counter": {"count": 0}
    }


def default_music_data() -> dict[str, Any]:
    return {
        "current_mood": "Hayalperest & İlham Dolu",
        "current_track": "Gece Melodileri & Yağmur Sesi",
        "current_artist": "Kod Yazma Modum",
        "vibe_note": "Kulaklığımı takıp yeni şehir rotaları kurarken veya Python yazarken ruh hâlime eşlik eden sesler.",
        "playlists": [
            {
                "id": "pl-coding",
                "title": "Gece Kod Yazma Modu",
                "mood": "Odak",
                "tracks": "Lo-fi beats · Piyano · Yağmur ambiyansı",
                "description": "Algoritma çözerken ve yeni projeler geliştirirken zihnimi sakinleştiren liste.",
                "link": ""
            },
            {
                "id": "pl-roadtrip",
                "title": "Yolculuk & Gün Batımı",
                "mood": "Özgürlük",
                "tracks": "Akustik pop · Indie · Yol şarkıları",
                "description": "Motosiklet, bisiklet ya da şehirlerarası yolculuklarda camdan dışarı bakmalık melodiler.",
                "link": ""
            },
            {
                "id": "pl-pisces",
                "title": "Balık Burcu Hayal Saatleri",
                "mood": "Duygusal",
                "tracks": "Soft vokaller · Dream pop · Nostaljik notalar",
                "description": "Fotoğraf düzenlerken ve günlük yazarken iç dünyama en çok yakışan parçalar.",
                "link": ""
            }
        ]
    }


def default_guestbook_data() -> list[dict[str, Any]]:
    return [
        {
            "id": "gb-1",
            "name": "Esma",
            "mood": "💜",
            "date": "2026-12-27",
            "message": "Dijital dünyama hoş geldin! Buraya küçük bir selam, bir öneri ya da tatlı bir not bırakabilirsin."
        },
        {
            "id": "gb-2",
            "name": "Bir Yol Arkadaşı",
            "mood": "✨",
            "date": "2026-12-27",
            "message": "Mor ve lila tonları, harita ve fotoğraf galerisi çok samimi olmuş. Yeni şehirlerin fotoğraflarını merakla bekliyoruz!"
        }
    ]


def ensure_schema(data: dict[str, Any]) -> bool:
    """Eski diary_data.json içeriğini hiç silmeden yeni alanları ekler."""
    changed = False
    if "music" not in data or not isinstance(data.get("music"), dict):
        data["music"] = default_music_data()
        changed = True
    if "guestbook" not in data or not isinstance(data.get("guestbook"), list):
        data["guestbook"] = default_guestbook_data()
        changed = True
    if "fun_counter" not in data or not isinstance(data.get("fun_counter"), dict):
        data["fun_counter"] = {"count": 0}
        changed = True

    for place in data.get("places", []):
        if "photos" not in place or not isinstance(place.get("photos"), list) or not place["photos"]:
            primary = place.get("photo") or "/static/images/gallery-travel.jpg"
            place["photos"] = [
                {
                    "id": f"cph-{place.get('id', uuid.uuid4().hex[:6])}-0",
                    "url": primary,
                    "caption": place.get("highlight") or f"{place.get('name', 'Şehir')} karesi",
                    "date": place.get("date") or "Anı Defterimden",
                }
            ]
            changed = True
    return changed


def save_data(data: dict[str, Any]) -> None:
    """Veriyi güvenli (atomik) şekilde UTF-8 JSON olarak kaydeder."""
    ensure_directories()
    temp_file = DATA_FILE.with_suffix(".tmp")
    with temp_file.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    temp_file.replace(DATA_FILE)


def load_data() -> dict[str, Any]:
    """Veri dosyasını okur; yoksa başlangıç verisi oluşturur, eksik yeni alanları güvenle tamamlar."""
    ensure_directories()
    with DATA_LOCK:
        if not DATA_FILE.exists():
            seed = default_seed_data()
            ensure_schema(seed)
            save_data(seed)
            return seed
        try:
            with DATA_FILE.open("r", encoding="utf-8") as f:
                data = json.load(f)
        except (json.JSONDecodeError, OSError):
            seed = default_seed_data()
            ensure_schema(seed)
            save_data(seed)
            return seed
        if ensure_schema(data):
            save_data(data)
        return data


def is_allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def save_uploaded_image(file_storage) -> str | None:
    """Yüklenen görseli doğrular, güvenli UUID adıyla static/uploads içine kaydeder."""
    if not file_storage or not file_storage.filename:
        return None
    if not is_allowed_file(file_storage.filename):
        raise ValueError("Desteklenmeyen dosya türü. Lütfen PNG, JPG, JPEG, WEBP veya GIF yükleyin.")
    ext = file_storage.filename.rsplit(".", 1)[1].lower()
    unique_name = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}.{ext}"
    dest = UPLOAD_DIR / unique_name
    file_storage.save(str(dest))
    return f"/static/uploads/{unique_name}"


def remove_uploaded_file_if_local(image_url: str | None) -> None:
    """Yalnızca static/uploads içindeki kullanıcı dosyalarını güvenli şekilde siler."""
    if not image_url or not image_url.startswith("/static/uploads/"):
        return
    filename = image_url.removeprefix("/static/uploads/").strip()
    if not filename or "/" in filename or "\\" in filename:
        return
    target = (UPLOAD_DIR / filename).resolve()
    if target.parent == UPLOAD_DIR.resolve() and target.is_file():
        try:
            target.unlink()
        except OSError:
            pass


def parse_float(value: Any, fallback: float | None = None) -> float | None:
    try:
        return float(str(value).replace(",", ".").strip())
    except (TypeError, ValueError):
        return fallback


# ---------------- Sayfa Rotaları ---------------- #

@app.route("/")
def index():
    data = load_data()
    return render_template("index.html", data=data)


@app.route("/uploads/<path:filename>")
def uploaded_file(filename: str):
    return send_from_directory(str(UPLOAD_DIR), filename)


# ---------------- JSON API Rotaları ---------------- #

@app.route("/api/data", methods=["GET"])
def api_get_data():
    return jsonify(load_data())


@app.route("/api/photos", methods=["POST"])
def api_add_photo():
    title = (request.form.get("title") or "").strip()
    location = (request.form.get("location") or "").strip() or "Anı Arşivim"
    date = (request.form.get("date") or "").strip() or datetime.now().strftime("%Y-%m-%d")
    category = (request.form.get("category") or "").strip() or "Anılar"
    caption = (request.form.get("caption") or "").strip()

    if not title:
        return jsonify({"error": "Lütfen fotoğraf için bir başlık yazın."}), 400

    image_file = request.files.get("image")
    if not image_file or not image_file.filename:
        return jsonify({"error": "Lütfen bir fotoğraf dosyası seçin."}), 400

    try:
        image_url = save_uploaded_image(image_file)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    new_photo = {
        "id": f"photo-{uuid.uuid4().hex[:8]}",
        "title": title,
        "location": location,
        "date": date,
        "category": category,
        "caption": caption or "Kendi arşivime eklediğim özel bir kare.",
        "image": image_url,
        "sample": False,
    }

    with DATA_LOCK:
        if not DATA_FILE.exists():
            data = default_seed_data()
            save_data(data)
        else:
            with DATA_FILE.open("r", encoding="utf-8") as f:
                data = json.load(f)
        data.setdefault("photos", []).insert(0, new_photo)
        save_data(data)

    return jsonify({"message": "Fotoğraf galerine eklendi!", "photo": new_photo}), 201


@app.route("/api/photos/<photo_id>", methods=["DELETE"])
def api_delete_photo(photo_id: str):
    removed = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        photos = data.get("photos", [])
        remaining = []
        for item in photos:
            if item.get("id") == photo_id:
                removed = item
            else:
                remaining.append(item)
        if removed is None:
            return jsonify({"error": "Fotoğraf bulunamadı."}), 404
        data["photos"] = remaining
        save_data(data)

    remove_uploaded_file_if_local(removed.get("image"))
    return jsonify({"message": "Fotoğraf galeriden kaldırıldı."})


@app.route("/api/places", methods=["POST"])
def api_add_place():
    if request.content_type and "multipart/form-data" in request.content_type:
        payload = request.form
        image_file = request.files.get("image")
    else:
        payload = request.get_json(silent=True) or {}
        image_file = None

    name = (payload.get("name") or "").strip()
    region = (payload.get("region") or "").strip() or "Türkiye"
    date = (payload.get("date") or "").strip() or datetime.now().strftime("%Y-%m-%d")
    mood = (payload.get("mood") or "").strip() or "Keşif Dolu"
    highlight = (payload.get("highlight") or "").strip() or "Yeni gezi anım"
    note = (payload.get("note") or "").strip() or "Bu şehirden yeni anılar biriktirdim."
    lat = parse_float(payload.get("lat"))
    lng = parse_float(payload.get("lng"))

    if not name:
        return jsonify({"error": "Lütfen şehir veya yer adını yazın."}), 400
    if lat is None or lng is None or not (-90 <= lat <= 90) or not (-180 <= lng <= 180):
        return jsonify({"error": "Geçerli bir enlem/boylam seçin veya haritaya tıklayarak konum belirleyin."}), 400

    photo_url = "/static/images/gallery-travel.jpg"
    if image_file and image_file.filename:
        try:
            saved_url = save_uploaded_image(image_file)
            if saved_url:
                photo_url = saved_url
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

    new_place = {
        "id": f"city-{uuid.uuid4().hex[:8]}",
        "name": name,
        "region": region,
        "lat": round(lat, 5),
        "lng": round(lng, 5),
        "date": date,
        "mood": mood,
        "highlight": highlight,
        "note": note,
        "photo": photo_url,
        "photos": [
            {
                "id": f"cph-{uuid.uuid4().hex[:8]}",
                "url": photo_url,
                "caption": highlight,
                "date": date,
            }
        ],
        "custom": True,
    }

    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        data.setdefault("places", []).append(new_place)
        # Eğer kullanıcı gezi anısıyla birlikte kendi fotoğrafını da yüklediyse galeriye de ekle
        if photo_url.startswith("/static/uploads/"):
            data.setdefault("photos", []).insert(0, {
                "id": f"photo-{uuid.uuid4().hex[:8]}",
                "title": f"{name} · {highlight}",
                "location": name,
                "date": date,
                "category": "Seyahat",
                "caption": note,
                "image": photo_url,
                "sample": False,
            })
        save_data(data)

    return jsonify({"message": f"{name} gezi haritana eklendi!", "place": new_place}), 201


@app.route("/api/places/<place_id>", methods=["PUT"])
def api_update_place(place_id: str):
    payload = request.get_json(silent=True) or {}
    updated = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        for place in data.get("places", []):
            if place.get("id") == place_id:
                for field in ("date", "mood", "highlight", "note", "region"):
                    if field in payload and str(payload[field]).strip():
                        place[field] = str(payload[field]).strip()
                updated = deepcopy(place)
                break
        if updated is None:
            return jsonify({"error": "Şehir bulunamadı."}), 404
        save_data(data)

    return jsonify({"message": f"{updated['name']} anısı güncellendi!", "place": updated})


@app.route("/api/places/<place_id>", methods=["DELETE"])
def api_delete_place(place_id: str):
    removed = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        places = data.get("places", [])
        remaining = []
        for item in places:
            if item.get("id") == place_id:
                removed = item
            else:
                remaining.append(item)
        if removed is None:
            return jsonify({"error": "Şehir bulunamadı."}), 404
        data["places"] = remaining
        save_data(data)

    return jsonify({"message": f"{removed['name']} haritadan kaldırıldı."})


@app.route("/api/places/<place_id>/photos", methods=["POST"])
def api_add_place_photo(place_id: str):
    """Belirli bir şehre birden fazla fotoğraf ekler ve ana galeriyle eşitler."""
    caption = (request.form.get("caption") or "").strip()
    date = (request.form.get("date") or "").strip() or datetime.now().strftime("%Y-%m-%d")
    image_file = request.files.get("image")

    if not image_file or not image_file.filename:
        return jsonify({"error": "Lütfen eklenecek bir fotoğraf seçin."}), 400

    try:
        image_url = save_uploaded_image(image_file)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    new_item = {
        "id": f"cph-{uuid.uuid4().hex[:8]}",
        "url": image_url,
        "caption": caption or "Bu şehirden yeni bir anı karesi.",
        "date": date,
    }
    updated_place = None
    gallery_photo = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        for place in data.get("places", []):
            if place.get("id") == place_id:
                place.setdefault("photos", []).insert(0, new_item)
                place["photo"] = image_url
                updated_place = deepcopy(place)
                gallery_photo = {
                    "id": f"photo-{uuid.uuid4().hex[:8]}",
                    "title": f"{place['name']} · {caption[:36] if caption else 'Gezi Anısı'}",
                    "location": place["name"],
                    "date": date,
                    "category": "Seyahat",
                    "caption": new_item["caption"],
                    "image": image_url,
                    "sample": False,
                }
                data.setdefault("photos", []).insert(0, gallery_photo)
                break
        if updated_place is None:
            remove_uploaded_file_if_local(image_url)
            return jsonify({"error": "Şehir bulunamadı."}), 404
        save_data(data)

    return jsonify({
        "message": f"{updated_place['name']} albümüne yeni fotoğraf eklendi!",
        "place": updated_place,
        "photo": gallery_photo,
    }), 201


@app.route("/api/places/<place_id>/photos/<photo_id>", methods=["DELETE"])
def api_delete_place_photo(place_id: str, photo_id: str):
    """Şehir albümünden tek bir fotoğrafı kaldırır (en az 1 fotoğraf bırakır)."""
    removed_url = None
    updated_place = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        for place in data.get("places", []):
            if place.get("id") == place_id:
                photos = place.get("photos", [])
                if len(photos) <= 1:
                    return jsonify({"error": "Şehir kartında en az bir görsel kalmalıdır."}), 400
                remaining = []
                for item in photos:
                    if item.get("id") == photo_id:
                        removed_url = item.get("url")
                    else:
                        remaining.append(item)
                if removed_url is None:
                    return jsonify({"error": "Fotoğraf bulunamadı."}), 404
                place["photos"] = remaining
                place["photo"] = remaining[0]["url"]
                updated_place = deepcopy(place)
                break
        if updated_place is None:
            return jsonify({"error": "Şehir bulunamadı."}), 404
        save_data(data)

    return jsonify({"message": "Fotoğraf şehir albümünden kaldırıldı.", "place": updated_place})


# ---------------- Müzik & Ruh Hâli API ---------------- #

@app.route("/api/music/now", methods=["PUT"])
def api_update_music_now():
    payload = request.get_json(silent=True) or {}
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        music = data["music"]
        for field in ("current_mood", "current_track", "current_artist", "vibe_note"):
            if field in payload and str(payload[field]).strip():
                music[field] = str(payload[field]).strip()
        updated = deepcopy(music)
        save_data(data)

    return jsonify({"message": "Ruh hâlin ve şarkın güncellendi!", "music": updated})


@app.route("/api/music/playlists", methods=["POST"])
def api_add_playlist():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    mood = (payload.get("mood") or "").strip() or "Favori"
    tracks = (payload.get("tracks") or "").strip() or "Özenle seçilmiş melodiler"
    description = (payload.get("description") or "").strip() or "Ruh hâlime eşlik eden çalma listem."
    raw_link = (payload.get("link") or "").strip()
    link = raw_link if raw_link.startswith(("https://", "http://")) else ""

    if not title:
        return jsonify({"error": "Lütfen çalma listesi adını yazın."}), 400

    new_pl = {
        "id": f"pl-{uuid.uuid4().hex[:8]}",
        "title": title,
        "mood": mood,
        "tracks": tracks,
        "description": description,
        "link": link,
    }
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        data["music"].setdefault("playlists", []).insert(0, new_pl)
        save_data(data)

    return jsonify({"message": "Çalma listen eklendi!", "playlist": new_pl}), 201


@app.route("/api/music/playlists/<playlist_id>", methods=["DELETE"])
def api_delete_playlist(playlist_id: str):
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        items = data["music"].get("playlists", [])
        remaining = [p for p in items if p.get("id") != playlist_id]
        if len(remaining) == len(items):
            return jsonify({"error": "Çalma listesi bulunamadı."}), 404
        data["music"]["playlists"] = remaining
        save_data(data)

    return jsonify({"message": "Çalma listesi kaldırıldı."})


# ---------------- Ziyaretçi Defteri & Eğlenceli Sayaç API ---------------- #

@app.route("/api/fun-counter/click", methods=["POST"])
def api_fun_counter_click():
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        current = int(data["fun_counter"].get("count", 0)) + 1
        data["fun_counter"]["count"] = current
        save_data(data)

    return jsonify({"count": current})


@app.route("/api/guestbook", methods=["POST"])
def api_add_guestbook():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip() or "Anonim Ziyaretçi"
    mood = (payload.get("mood") or "").strip() or "💜"
    message = (payload.get("message") or "").strip()

    if not message:
        return jsonify({"error": "Lütfen bırakmak istediğin kısa notu yaz."}), 400

    new_entry = {
        "id": f"gb-{uuid.uuid4().hex[:8]}",
        "name": name[:50],
        "mood": mood[:6],
        "date": datetime.now().strftime("%Y-%m-%d"),
        "message": message[:320],
    }
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        data["guestbook"].insert(0, new_entry)
        save_data(data)

    return jsonify({"message": "Tatlı notun ziyaretçi defterine eklendi!", "entry": new_entry}), 201


@app.route("/api/guestbook/<entry_id>", methods=["DELETE"])
def api_delete_guestbook(entry_id: str):
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        ensure_schema(data)
        entries = data.get("guestbook", [])
        remaining = [e for e in entries if e.get("id") != entry_id]
        if len(remaining) == len(entries):
            return jsonify({"error": "Ziyaretçi notu bulunamadı."}), 404
        data["guestbook"] = remaining
        save_data(data)

    return jsonify({"message": "Not defterden kaldırıldı."})


@app.route("/api/dreams/countries/<country_id>", methods=["PUT"])
def api_update_country(country_id: str):
    payload = request.get_json(silent=True) or {}
    valid_statuses = {"Hayalim", "Planlıyorum", "Gittim"}
    updated = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        for country in data.get("dream_countries", []):
            if country.get("id") == country_id:
                if "status" in payload and payload["status"] in valid_statuses:
                    country["status"] = payload["status"]
                if "note" in payload and str(payload["note"]).strip():
                    country["note"] = str(payload["note"]).strip()
                updated = deepcopy(country)
                break
        if updated is None:
            return jsonify({"error": "Ülke bulunamadı."}), 404
        save_data(data)

    return jsonify({"message": f"{updated['name']} güncellendi!", "country": updated})


@app.route("/api/pisces-notes", methods=["POST"])
def api_add_pisces_note():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    content = (payload.get("content") or "").strip()
    mood = (payload.get("mood") or "").strip() or "Hayalperest"
    if not title or not content:
        return jsonify({"error": "Lütfen başlık ve kısa not alanlarını doldurun."}), 400

    new_note = {
        "id": f"pnote-{uuid.uuid4().hex[:8]}",
        "mood": mood,
        "date": datetime.now().strftime("%Y-%m-%d"),
        "title": title,
        "content": content,
    }
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        data.setdefault("pisces", {}).setdefault("notes", []).insert(0, new_note)
        save_data(data)

    return jsonify({"message": "İç dünya notun eklendi!", "note": new_note}), 201


@app.route("/api/pisces-notes/<note_id>", methods=["DELETE"])
def api_delete_pisces_note(note_id: str):
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        notes = data.get("pisces", {}).get("notes", [])
        remaining = [n for n in notes if n.get("id") != note_id]
        if len(remaining) == len(notes):
            return jsonify({"error": "Not bulunamadı."}), 404
        data["pisces"]["notes"] = remaining
        save_data(data)

    return jsonify({"message": "Not silindi."})


@app.route("/api/projects", methods=["POST"])
def api_add_project():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    description = (payload.get("description") or "").strip()
    category = (payload.get("category") or "").strip() or "Yazılım"
    status = (payload.get("status") or "").strip() or "Geliştiriliyor"
    raw_tags = (payload.get("tags") or "").strip()
    tags = [t.strip() for t in raw_tags.split(",") if t.strip()] if isinstance(raw_tags, str) else []
    if not title or not description:
        return jsonify({"error": "Proje adı ve açıklaması gerekli."}), 400

    new_project = {
        "id": f"proj-{uuid.uuid4().hex[:8]}",
        "category": category,
        "status": status,
        "title": title,
        "description": description,
        "tags": tags or [category],
        "year": datetime.now().strftime("%Y"),
    }
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        data.setdefault("projects", []).insert(0, new_project)
        save_data(data)

    return jsonify({"message": "Proje portföyüne eklendi!", "project": new_project}), 201


@app.route("/api/goals/<goal_id>/toggle", methods=["POST"])
def api_toggle_goal(goal_id: str):
    updated = None
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        for goal in data.get("goals", []):
            if goal.get("id") == goal_id:
                goal["done"] = not bool(goal.get("done"))
                updated = deepcopy(goal)
                break
        if updated is None:
            return jsonify({"error": "Hedef bulunamadı."}), 404
        save_data(data)

    return jsonify({"message": "Hedef durumu güncellendi.", "goal": updated})


@app.route("/api/social", methods=["POST"])
def api_add_social():
    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()
    description = (payload.get("description") or "").strip()
    category = (payload.get("category") or "").strip() or "Etkinlikler"
    highlight = (payload.get("highlight") or "").strip() or "Topluluk · Deneyim"
    period = (payload.get("period") or "").strip() or datetime.now().strftime("%Y")

    if not title or not description:
        return jsonify({"error": "Etkinlik başlığı ve açıklaması gerekli."}), 400

    new_item = {
        "id": f"soc-{uuid.uuid4().hex[:8]}",
        "category": category,
        "title": title,
        "period": period,
        "description": description,
        "highlight": highlight,
    }
    with DATA_LOCK:
        with DATA_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
        data.setdefault("social", []).insert(0, new_item)
        save_data(data)

    return jsonify({"message": "Sosyal hayat anın eklendi!", "item": new_item}), 201


@app.errorhandler(413)
def file_too_large(_error):
    return jsonify({"error": f"Fotoğraf boyutu en fazla {MAX_UPLOAD_MB} MB olabilir."}), 413


# ---------------- Spyder 6 Uyumlu Çalıştırıcı ---------------- #

def find_available_port(preferred: int = 5000, max_tries: int = 15) -> int:
    for port in range(preferred, preferred + max_tries):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return preferred


def running_in_spyder_or_ipython() -> bool:
    return (
        "SPY_PYTHONPATH" in os.environ
        or "SPYDER_ARGS" in os.environ
        or "ipykernel" in sys.modules
        or "IPython" in sys.modules
    )


def run_server() -> None:
    ensure_directories()
    load_data()

    host = "127.0.0.1"
    port = int(os.environ.get("PORT", find_available_port(5000)))
    url = f"http://{host}:{port}"

    print("\n" + "=" * 62)
    print("  ✨ Benim Dijital Dünyam — Esma Akkoyun ✨")
    print(f"  🌐 Adres: {url}")
    print(f"  📁 Veri dosyası: {DATA_FILE}")
    print(f"  📸 Yüklenen fotoğraflar: {UPLOAD_DIR}")
    if running_in_spyder_or_ipython():
        print("  🧪 Spyder / IPython ortamı algılandı (use_reloader=False aktif).")
    print("  🛑 Durdurmak için: Stop düğmesine basın veya Ctrl+C yapın.")
    print("=" * 62 + "\n")

    no_browser = os.environ.get("NO_BROWSER") == "1"
    if not no_browser:
        threading.Timer(1.2, lambda: webbrowser.open(url)).start()

    # Spyder 6 IPython konsolunda SystemExit / çift süreç hatasını önlemek için
    # use_reloader=False ve debug=False ile güvenli çalıştırma.
    try:
        app.run(host=host, port=port, debug=False, use_reloader=False, threaded=True)
    except KeyboardInterrupt:
        print("\nSunucu güvenli bir şekilde durduruldu. Görüşürüz Esma! 💜")


if __name__ == "__main__":
    run_server()
