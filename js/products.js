// Mahsulotlar bazasi. Nomi, narxi va shtrix-kodi haqiqiy: narxbozor.uz (Toshkent do'konlari, 2026-yil dekabrgacha).
// Suratlari: Open Food Facts (CC BY-SA). Narx o'zgarsa, faqat shu faylni tahrirlang.
//
// narx – so'm;  eski – aksiyadan oldingi narx;  kg – tortib sotiladigan tovarning og'irligi
// shape, w, h, d – 3D shakli va o'lchami (metrda), Blender skripti ham shu yerdan o'qiydi
window.PRODUCTS = [
  // ---------- Ichimliklar ----------
  { "id": "cola15", "nom": "Coca-Cola 1,5 l", "narx": 14790, "ean": "4780069000154", "shape": "pet", "w": 0.092, "h": 0.325, "d": 0.092 },
  { "id": "colacan", "nom": "Coca-Cola banka 250 ml", "narx": 5800, "ean": "4780069000482", "shape": "can", "w": 0.053, "h": 0.135, "d": 0.053 },
  { "id": "pepsi1", "nom": "Pepsi 1 l", "narx": 9990, "ean": "4780022620153", "shape": "shisha", "w": 0.079, "h": 0.285, "d": 0.079 },
  { "id": "pepsizero", "nom": "Pepsi Zero 1,5 l", "narx": 10490, "ean": "4780022622119", "shape": "pet", "w": 0.092, "h": 0.325, "d": 0.092 },
  { "id": "fanta15", "nom": "Fanta Orange 1,5 l", "narx": 14790, "ean": "4780069000192", "shape": "shisha", "w": 0.099, "h": 0.325, "d": 0.099 },
  { "id": "fanta1", "nom": "Fanta Orange 1 l", "narx": 10990, "ean": "4780069000185", "shape": "pet", "w": 0.082, "h": 0.28, "d": 0.082 },
  { "id": "sprite1", "nom": "Sprite 1 l", "narx": 10990, "ean": "4780069000222", "shape": "shisha", "w": 0.088, "h": 0.285, "d": 0.088 },
  { "id": "mojito1", "nom": "Sprite Mojito 1 l", "narx": 10990, "ean": "4780069001199", "shape": "shisha", "w": 0.081, "h": 0.285, "d": 0.081 },
  { "id": "dew1", "nom": "Mountain Dew 1 l", "narx": 6990, "ean": "4780022621631", "shape": "shisha", "w": 0.081, "h": 0.285, "d": 0.081 },
  { "id": "lipton", "nom": "Lipton mango sovuq choy 1 l", "narx": 8990, "ean": "4780022622324", "shape": "shisha", "w": 0.076, "h": 0.28, "d": 0.076 },
  { "id": "liptonshaftoli", "nom": "Lipton shaftoli sovuq choy 1 l", "narx": 8990, "ean": "4780022620542", "shape": "shisha", "w": 0.079, "h": 0.28, "d": 0.079 },
  { "id": "liptonlimon", "nom": "Lipton limon sovuq choy 1,5 l", "narx": 13990, "ean": "4780022620856", "shape": "shisha", "w": 0.09, "h": 0.325, "d": 0.09 },
  { "id": "fuse", "nom": "Fuse Tea mango-ananas 1 l", "narx": 10800, "ean": "4780069000307", "shape": "shisha", "w": 0.083, "h": 0.28, "d": 0.083 },
  { "id": "dinayolma", "nom": "Dinay olma sharbati 0,5 l", "narx": 8990, "ean": "4780019900060", "shape": "shisha", "w": 0.056, "h": 0.2, "d": 0.056 },
  { "id": "dinayanor", "nom": "Dinay anor sharbati 0,5 l", "narx": 9990, "ean": "4780019900428", "shape": "shisha", "w": 0.056, "h": 0.2, "d": 0.056 },
  { "id": "cappy", "nom": "Cappy Pulpy apelsin 1 l", "narx": 17490, "ean": "4780069000376", "shape": "shisha", "w": 0.069, "h": 0.27, "d": 0.069 },
  { "id": "montella", "nom": "Montella Refresh olma-qorag'at 0,45 l", "narx": 13490, "ean": "4780101735587", "shape": "can", "w": 0.063, "h": 0.168, "d": 0.063 },
  { "id": "feyxoa", "nom": "Montella Refresh feyxoa 0,45 l", "narx": 12990, "ean": "4780101735600", "shape": "can", "w": 0.063, "h": 0.168, "d": 0.063 },
  { "id": "bonaqua", "nom": "BonAqua gazli suv 0,5 l", "narx": 3590, "ean": "4780069000055", "shape": "pet", "w": 0.064, "h": 0.215, "d": 0.064 },
  { "id": "hydro", "nom": "Hydrolife Eco suv 1 l", "narx": 4090, "ean": "4780012960177", "shape": "pet", "w": 0.08, "h": 0.28, "d": 0.08 },
  { "id": "dobriy", "nom": "Dobriy olma sharbati 1 l", "narx": 22490, "ean": "4607042434877", "shape": "tetra", "w": 0.08, "h": 0.235, "d": 0.062 },

  // ---------- Sut mahsulotlari ----------
  { "id": "musaffo", "nom": "Musaffo sut 3,2% 1 l", "narx": 16890, "ean": "4780047221717", "shape": "tetra", "w": 0.08, "h": 0.205, "d": 0.062 },
  { "id": "musaffo2", "nom": "Musaffo sut 2% 1 l", "narx": 14500, "ean": "4780047221700", "shape": "tetra", "w": 0.08, "h": 0.205, "d": 0.062 },
  { "id": "lactelsut", "nom": "Lactel sut 2% 1 l", "narx": 15490, "ean": "4780042470011", "shape": "tetra", "w": 0.092, "h": 0.2, "d": 0.062 },
  { "id": "lactel", "nom": "Lactel laktozasiz sut 2% 1 l", "narx": 23990, "ean": "4780100651642", "shape": "tetra", "w": 0.092, "h": 0.2, "d": 0.062 },
  { "id": "nesqchoco", "nom": "Nesquik shokoladli sut 1 l", "narx": 22990, "ean": "4780042470097", "shape": "tetra", "w": 0.09, "h": 0.2, "d": 0.062 },
  { "id": "nesqqul", "nom": "Nesquik qulupnayli sut 1 l", "narx": 22990, "ean": "4780042470110", "shape": "tetra", "w": 0.09, "h": 0.2, "d": 0.062 },
  { "id": "puremilky", "nom": "Pure Milky sut 2,5% 1 l", "narx": 15790, "ean": "4780080131363", "shape": "tetra", "w": 0.085, "h": 0.21, "d": 0.062 },
  { "id": "qatiq", "nom": "Pure Milky qatiq 3% 900 g", "narx": 19990, "ean": "4780080131417", "shape": "cup", "w": 0.15, "h": 0.105, "d": 0.15 },
  { "id": "dobroe", "nom": "Dobroe Utro qulupnay yogurti", "narx": 11490, "ean": "4780104700582", "shape": "shisha", "w": 0.052, "h": 0.185, "d": 0.052 },
  { "id": "activia", "nom": "Activia ichimlik yogurti 260 g", "narx": 15990, "ean": "4870206415221", "shape": "shisha", "w": 0.062, "h": 0.165, "d": 0.062 },
  { "id": "actimel", "nom": "Actimel qulupnayli 95 g", "narx": 7490, "ean": "4600605031308", "shape": "shisha", "w": 0.039, "h": 0.1, "d": 0.039 },
  { "id": "tayoqcha", "nom": "Musayev pishloq tayoqchalari 150 g", "narx": 26490, "ean": "4780146340081", "shape": "links", "w": 0.1, "h": 0.2, "d": 0.02 },
  { "id": "engil", "nom": "Engil qulupnayli sirok 35 g", "narx": 4290, "ean": "4780047222684", "shape": "bag", "w": 0.04, "h": 0.1, "d": 0.022 },

  // ---------- Kolbasa bo'limi ----------
  { "id": "doktor", "nom": "To'xtaniyoz Ota Doktorskaya 400 g", "narx": 39990, "ean": "4780014590518", "shape": "sausage", "w": 0.077, "h": 0.21, "d": 0.077 },
  { "id": "samo", "nom": "Samo Doktorskaya 700 g", "narx": 42990, "ean": "4780080861758", "shape": "sausage", "w": 0.09, "h": 0.265, "d": 0.09 },
  { "id": "aslbaraka", "nom": "Asl Baraka Doktorskaya 450 g", "narx": 46990, "ean": "4780080860638", "shape": "sausage", "w": 0.074, "h": 0.22, "d": 0.074 },
  { "id": "andalus", "nom": "Andalus Doktorskaya 700 g", "narx": 54990, "ean": "4780016112589", "shape": "sausage", "w": 0.086, "h": 0.25, "d": 0.086 },
  { "id": "moskov", "nom": "Sherin Moskovskaya maxsus", "narx": 59990, "ean": "4780016112336", "shape": "sausage", "w": 0.062, "h": 0.36, "d": 0.062 },
  { "id": "zaytun", "nom": "Andalus zaytun moyli 700 g", "narx": 65990, "ean": "4780016111667", "shape": "sausage", "w": 0.094, "h": 0.255, "d": 0.094 },
  { "id": "farah", "nom": "Sherin Farah 500 g", "narx": 44990, "ean": "4780016111278", "shape": "sausage", "w": 0.056, "h": 0.32, "d": 0.056 },
  { "id": "polsha", "nom": "Asl Baraka Polsha 500 g", "narx": 55990, "ean": "4780080860577", "shape": "sausage", "w": 0.056, "h": 0.28, "d": 0.056 },
  { "id": "shoh", "nom": "TIM Shoh kolbasa 500 g", "narx": 41990, "ean": "4780016111490", "shape": "sausage", "w": 0.06, "h": 0.27, "d": 0.06 },
  { "id": "osman", "nom": "Samo Osmanskaya 500 g", "narx": 22890, "ean": "4780080861482", "shape": "sausage", "w": 0.054, "h": 0.3, "d": 0.054 },
  { "id": "gavhar", "nom": "Asl Baraka Gavhar 500 g", "narx": 43990, "ean": "4780080861994", "shape": "sausage", "w": 0.054, "h": 0.33, "d": 0.054 },
  { "id": "ovchi", "nom": "TIM ovchi kolbasachalari 200 g", "narx": 18990, "ean": "4780016110103", "shape": "links", "w": 0.062, "h": 0.2, "d": 0.03 },
  { "id": "timsosiska", "nom": "TIM Raduga sosiska 700 g", "narx": 39900, "ean": "4780016112824", "shape": "links", "w": 0.19, "h": 0.2, "d": 0.034 },
  { "id": "sutli", "nom": "Sherin Sutli Extra sosiska 700 g", "narx": 66900, "ean": "4780016112893", "shape": "links", "w": 0.17, "h": 0.23, "d": 0.034 },

  // ---------- Chips va gazaklar ----------
  { "id": "lays", "nom": "Lay's smetana va ko'kat 70 g", "narx": 11490, "ean": "4690388119157", "shape": "bag", "w": 0.17, "h": 0.235, "d": 0.06 },
  { "id": "maxx", "nom": "Lay's Maxx barbekyu 100 g", "narx": 19990, "ean": "4690388121457", "shape": "bag", "w": 0.17, "h": 0.23, "d": 0.06 },
  { "id": "nachos", "nom": "Cheers Nachos pishloqli 70 g", "narx": 10490, "ean": "4780047861371", "shape": "bag", "w": 0.15, "h": 0.21, "d": 0.055 },
  { "id": "cheers", "nom": "Cheers pishloqli chips 70 g", "narx": 10990, "ean": "4780047860831", "shape": "bag", "w": 0.165, "h": 0.215, "d": 0.055 },
  { "id": "flint", "nom": "Flint pishloqli suxari 100 g", "narx": 7990, "ean": "4780137640121", "shape": "bag", "w": 0.181, "h": 0.19, "d": 0.05 },
  { "id": "cheetos", "nom": "Cheetos pishloqli 45 g", "narx": 4990, "ean": "4780073120497", "shape": "bag", "w": 0.176, "h": 0.2, "d": 0.05 },
  { "id": "pringles", "nom": "Pringles Original 165 g", "narx": 35490, "ean": "5053990101573", "shape": "tube", "w": 0.075, "h": 0.235, "d": 0.075 },
  { "id": "pringlesq", "nom": "Pringles smetana-piyoz 165 g", "narx": 35490, "ean": "5053990101597", "shape": "tube", "w": 0.075, "h": 0.235, "d": 0.075 },

  // ---------- Shirinliklar ----------
  { "id": "oreo", "nom": "Oreo Original", "narx": 13490, "ean": "7622210309358", "shape": "bar", "w": 0.2, "h": 0.045, "d": 0.045 },
  { "id": "nuts", "nom": "Nuts batonchik 50 g", "narx": 10000, "ean": "46003553", "shape": "bar", "w": 0.138, "h": 0.044, "d": 0.022 },
  { "id": "bueno", "nom": "Kinder Bueno 43 g", "narx": 14490, "ean": "80052760", "shape": "bar", "w": 0.153, "h": 0.046, "d": 0.024 },
  { "id": "kitkat", "nom": "KitKat Chunky Duo 64 g", "narx": 15490, "ean": "3800020453445", "shape": "bar", "w": 0.19, "h": 0.042, "d": 0.022 },
  { "id": "twix", "nom": "Twix batonchik 46 g", "narx": 10000, "ean": "6221134032598", "shape": "bar", "w": 0.111, "h": 0.042, "d": 0.02 },
  { "id": "mars", "nom": "Mars batonchik 50 g", "narx": 9500, "ean": "4011100091108", "shape": "bar", "w": 0.152, "h": 0.042, "d": 0.022 },
  { "id": "snickers", "nom": "Snickers Super 87 g", "narx": 13500, "ean": "4670082522767", "shape": "bar", "w": 0.17, "h": 0.046, "d": 0.024 },
  { "id": "nestle", "nom": "Nestle sutli shokolad 75 g", "narx": 12990, "ean": "4600680035215", "shape": "plitka", "w": 0.071, "h": 0.16, "d": 0.071 },
  { "id": "milka", "nom": "Milka g'ovak oq shokolad 95 g", "narx": 18990, "ean": "7622210371706", "shape": "plitka", "w": 0.085, "h": 0.17, "d": 0.085 },
  { "id": "alpen", "nom": "Alpen Gold qulupnay-yogurt 80 g", "narx": 13950, "ean": "7622202035463", "shape": "plitka", "w": 0.08, "h": 0.165, "d": 0.08 },
  { "id": "maxfun", "nom": "Alpen Gold Max Fun 130 g", "narx": 25990, "ean": "7622202397448", "shape": "plitka", "w": 0.085, "h": 0.185, "d": 0.085 },
  { "id": "ferrero", "nom": "Ferrero Rocher 200 g", "narx": 159990, "ean": "8000500037874", "shape": "box", "w": 0.19, "h": 0.11, "d": 0.045 },
  { "id": "raffaello", "nom": "Raffaello konfetlari 70 g", "narx": 39490, "ean": "8000500313138", "shape": "box", "w": 0.086, "h": 0.15, "d": 0.04 },
  { "id": "haribo", "nom": "Haribo Goldbears 80 g", "narx": 6990, "ean": "8691216090439", "shape": "bag", "w": 0.129, "h": 0.165, "d": 0.03 },
  { "id": "nutella", "nom": "Nutella 350 g", "narx": 71490, "ean": "80177173", "shape": "flakon", "w": 0.078, "h": 0.115, "d": 0.056 },
  { "id": "chococream", "nom": "Chococream shokoladli pasta 400 g", "narx": 49990, "ean": "4780033020065", "shape": "cup", "w": 0.135, "h": 0.085, "d": 0.095 },

  // ---------- Qahva, kakao, nonushta ----------
  { "id": "nescafe", "nom": "Nescafe Classic 95 g", "narx": 44990, "ean": "4600680010632", "shape": "flakon", "w": 0.072, "h": 0.155, "d": 0.054 },
  { "id": "nesquik", "nom": "Nesquik kakao 200 g", "narx": 44990, "ean": "8445290521408", "shape": "flakon", "w": 0.097, "h": 0.17, "d": 0.06 },
  { "id": "nesqnon", "nom": "Nesquik tayyor nonushta 210 g", "narx": 37990, "ean": "5900020042880", "shape": "bag", "w": 0.193, "h": 0.25, "d": 0.065 },

  // ---------- Bakaleya ----------
  { "id": "turon", "nom": "Turon bug'doy uni 2 kg", "narx": 26490, "ean": "4780044890121", "shape": "pouch", "w": 0.14, "h": 0.23, "d": 0.085 },
  { "id": "oltindon", "nom": "Oltin Don bug'doy uni 1 kg", "narx": 13990, "ean": "4780029390110", "shape": "pouch", "w": 0.12, "h": 0.2, "d": 0.065 },
  { "id": "oleyna", "nom": "Oleyna kungaboqar yog'i 1 l", "narx": 28390, "ean": "4607083550482", "shape": "shisha", "w": 0.079, "h": 0.275, "d": 0.079 },
  { "id": "grechka", "nom": "Makfa grechka 400 g", "narx": 19990, "ean": "4601780010003", "shape": "box", "w": 0.105, "h": 0.165, "d": 0.045 },
  { "id": "makaron", "nom": "Makfa makaron 400 g", "narx": 12990, "ean": "4601780009885", "shape": "bag", "w": 0.145, "h": 0.24, "d": 0.06 },
  { "id": "spagetti", "nom": "Makfa spagettini 400 g", "narx": 13990, "ean": "4601780026868", "shape": "pouch", "w": 0.09, "h": 0.28, "d": 0.035 },
  { "id": "tuz", "nom": "Yodlangan osh tuzi 1 kg", "narx": 3800, "ean": "4780013721265", "shape": "pouch", "w": 0.105, "h": 0.16, "d": 0.06 },
  { "id": "guruch", "nom": "UzRice Lazer guruch 950 g", "narx": 27500, "ean": "4780059850103", "shape": "pouch", "w": 0.115, "h": 0.215, "d": 0.055 },

  // ---------- Sous va konservalar ----------
  { "id": "heinz", "nom": "Heinz ketchup 342 g", "narx": 25990, "ean": "6290090011039", "shape": "flakon", "w": 0.059, "h": 0.185, "d": 0.036 },
  { "id": "monarch", "nom": "Monarch ketchup 1 kg", "narx": 15990, "ean": "4780011540035", "shape": "shisha", "w": 0.071, "h": 0.29, "d": 0.071 },
  { "id": "barilla", "nom": "Barilla Basilico sousi 380 g", "narx": 48990, "ean": "8076809513739", "shape": "shisha", "w": 0.089, "h": 0.14, "d": 0.089 },
  { "id": "noxat", "nom": "Bonduelle yashil no'xat 400 g", "narx": 17990, "ean": "3083680048774", "shape": "tin", "w": 0.076, "h": 0.11, "d": 0.076 },
  { "id": "makka", "nom": "Bonduelle makkajo'xori 340 g", "narx": 17990, "ean": "3083680002875", "shape": "tin", "w": 0.078, "h": 0.095, "d": 0.078 },
  { "id": "kukuruza", "nom": "365 kun makkajo'xori 425 ml", "narx": 12990, "ean": "4780094931225", "shape": "tin", "w": 0.076, "h": 0.11, "d": 0.076 },
  { "id": "tunes", "nom": "Moemore tunes 160 g", "narx": 32990, "ean": "4780108260075", "shape": "box", "w": 0.098, "h": 0.09, "d": 0.04 },

  // ---------- Uy uchun ----------
  { "id": "domestos", "nom": "Domestos qorday oq 750 ml", "narx": 34990, "ean": "8683130028988", "shape": "flakon", "w": 0.08, "h": 0.255, "d": 0.053 },
  { "id": "persil", "nom": "Persil kir yuvish kukuni 3 kg", "narx": 98990, "ean": "9000101584219", "shape": "pouch", "w": 0.24, "h": 0.31, "d": 0.11 },
  { "id": "vanish", "nom": "Vanish Oxi 100 ml", "narx": 16000, "ean": "4640018994579", "shape": "pouch", "w": 0.073, "h": 0.2, "d": 0.045 },
  { "id": "palmolive", "nom": "Palmolive zaytun shampuni 450 ml", "narx": 36990, "ean": "8718951556249", "shape": "flakon", "w": 0.091, "h": 0.215, "d": 0.05 },
  { "id": "clear", "nom": "Clear shampun 180 ml", "narx": 28990, "ean": "8683130075180", "shape": "flakon", "w": 0.078, "h": 0.17, "d": 0.039 },
  { "id": "cif", "nom": "Cif limon krem 500 ml", "narx": 39490, "ean": "8683130029459", "shape": "flakon", "w": 0.07, "h": 0.215, "d": 0.035 },
  { "id": "syoss", "nom": "Syoss keratin shampuni 440 ml", "narx": 35900, "ean": "4015100804867", "shape": "flakon", "w": 0.091, "h": 0.2, "d": 0.054 },
  { "id": "salfetka", "nom": "Sunlight salfetka 20 dona", "narx": 7490, "ean": "4780039110388", "shape": "box", "w": 0.165, "h": 0.165, "d": 0.03 },
  { "id": "maxgel", "nom": "Max idish yuvish geli 200 ml", "narx": 6490, "ean": "4780015353396", "shape": "cup", "w": 0.125, "h": 0.07, "d": 0.125 },

  // ---------- Non va mevalar ----------
  { "id": "baget", "nom": "365 kun turkcha baget", "narx": 6990, "ean": "4780094937326", "shape": "baget", "w": 0.094, "h": 0.3, "d": 0.074 },
  { "id": "non", "nom": "Issiq non (obi non)", "narx": 3900, "ean": "21103872", "shape": "non", "w": 0.25, "h": 0.05, "d": 0.25 },
  { "id": "olma", "nom": "Olma «Piros»", "narx": 12990, "kg": 0.2, "ean": "", "shape": "meva", "w": 0.07, "h": 0.07, "d": 0.07 },
  { "id": "banan", "nom": "Banan", "narx": 18990, "kg": 0.8, "ean": "", "shape": "meva", "w": 0.13, "h": 0.13, "d": 0.13 },
  { "id": "anor", "nom": "Anor", "narx": 19990, "kg": 0.3, "ean": "", "shape": "meva", "w": 0.08, "h": 0.08, "d": 0.08 },
  { "id": "limon", "nom": "Limon", "narx": 24990, "kg": 0.12, "ean": "", "shape": "meva", "w": 0.056, "h": 0.056, "d": 0.056 },
  { "id": "nok", "nom": "Xitoy noki", "narx": 14990, "kg": 0.25, "ean": "", "shape": "meva", "w": 0.086, "h": 0.086, "d": 0.086 },
  { "id": "piyoz", "nom": "Piyoz", "narx": 3390, "kg": 0.18, "ean": "", "shape": "meva", "w": 0.066, "h": 0.066, "d": 0.066 }
];

// Qaysi javonda qaysi tovar turishi. Bo'lim nomlari Blenderdagi javon nomlari bilan bir xil.
// Har bir bo'lim – pastdan yuqoriga qarab javonlar ro'yxati.
window.PLANOGRAM = {
  ich1: [["cola15"], ["cola15"], ["fanta1", "sprite1"], ["sprite1", "mojito1"], ["colacan"]],
  ich2: [["pepsizero"], ["pepsizero"], ["pepsi1"], ["dew1", "pepsi1"], ["montella", "feyxoa"]],
  ich3: [["fanta15"], ["fanta15"], ["fanta1"], ["mojito1", "sprite1"], ["colacan", "montella"]],
  ich4: [["liptonlimon"], ["liptonlimon"], ["lipton", "liptonshaftoli"], ["fuse"], ["dinayolma", "dinayanor"]],
  ich5: [["hydro"], ["hydro"], ["cappy"], ["cappy", "hydro"], ["bonaqua"]],
  sut: [
    ["puremilky", "musaffo", "lactelsut", "musaffo2", "qatiq"],
    ["musaffo2", "nesqchoco", "lactel", "nesqqul", "musaffo"],
    ["nesqqul", "puremilky", "musaffo", "lactel", "nesqchoco"],
    ["dobroe", "activia", "qatiq", "dobroe", "activia"],
    ["actimel", "tayoqcha", "engil", "activia", "actimel"]
  ],
  kolbasa: [
    ["doktor", "samo", "andalus", "aslbaraka", "zaytun", "moskov", "farah"],
    ["timsosiska", "shoh", "ovchi", "polsha", "sutli", "osman", "timsosiska"]
  ],
  osma: [["moskov", "gavhar", "farah", "polsha", "samo", "osman", "shoh", "andalus", "aslbaraka", "gavhar", "moskov", "farah"]],
  chips: [
    ["lays", "maxx", "lays"],
    ["cheetos", "lays", "nachos"],
    ["cheers", "maxx", "cheetos"],
    ["pringles", "pringlesq", "nachos"],
    ["flint", "pringlesq", "pringles"]
  ],
  shirin: [
    ["ferrero", "nutella", "raffaello", "ferrero"],
    ["haribo", "chococream", "nutella", "haribo"],
    ["milka", "alpen", "maxfun", "nestle", "milka"],
    ["oreo", "bueno", "twix", "kitkat"],
    ["snickers", "mars", "nuts", "bueno", "oreo"]
  ],
  choy: [
    ["dobriy", "nesqnon", "dobriy"],
    ["nesqnon", "dobriy", "nesqnon"],
    ["nesquik", "nescafe", "nesquik"],
    ["nescafe", "nesquik", "nescafe"],
    ["chococream", "nescafe", "nutella"]
  ],
  bakaleya: [
    ["turon", "oleyna", "turon"],
    ["oltindon", "guruch", "turon"],
    ["spagetti", "makaron", "oleyna"],
    ["grechka", "guruch", "makaron"],
    ["tuz", "grechka", "oltindon"]
  ],
  sous: [
    ["monarch", "oleyna", "monarch"],
    ["monarch", "heinz", "spagetti"],
    ["heinz", "barilla", "heinz"],
    ["noxat", "makka", "kukuruza"],
    ["tunes", "noxat", "makka", "tunes"]
  ],
  uy: [
    ["persil", "domestos", "persil"],
    ["domestos", "cif", "domestos"],
    ["palmolive", "cif", "syoss"],
    ["vanish", "clear", "palmolive"],
    ["maxgel", "salfetka", "syoss", "vanish"]
  ],
  kassa: [["kitkat", "twix"], ["bueno", "mars"], ["snickers", "nuts"]],
  olma: [["olma"]], banan: [["banan"]], anor: [["anor"]], nok: [["nok"]], limon: [["limon"]], piyoz: [["piyoz"]],
  non: [["non"], ["non"], ["baget"]]
};
