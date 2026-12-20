<?php

namespace Database\Seeders;

use App\Models\Attendance;
use App\Models\Classroom;
use App\Models\GameSession;
use App\Models\Question;
use App\Models\School;
use App\Models\Student;
use App\Models\Unit;
use App\Models\UnitMaterial;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $templateUnits = $this->seedTemplateCurriculum();
        $this->seedDemoHierarchy($templateUnits);
    }

    /**
     * @return array<int, Unit>
     */
    private function seedTemplateCurriculum(): array
    {
        Unit::whereNull('owner_id')->delete();

        $curriculum = [
            [
                'grade' => 1,
                'title' => 'Greetings & Classroom',
                'subtitle' => 'Sapaan ramah dan benda sehari-hari di ruang kelas',
                'theme_color' => '#16263E',
                'icon_key' => 'book',
                'sort_order' => 1,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Buku"?',
                        'english_text' => 'Book',
                        'phonetic_hint' => '/bʊk/ · Benda untuk membaca pelajaran',
                        'options' => ['Book', 'Chair', 'Window', 'Shoes'],
                        'illustration_key' => 'book',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Pensil"?',
                        'english_text' => 'Pencil',
                        'phonetic_hint' => '/ˈpen.səl/ · Alat tulis dari kayu dan grafit',
                        'options' => ['Pencil', 'Table', 'Door', 'Clock'],
                        'illustration_key' => 'pencil',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Kursi"?',
                        'english_text' => 'Chair',
                        'phonetic_hint' => '/tʃer/ · Tempat duduk siswa di kelas',
                        'options' => ['Chair', 'Ruler', 'Eraser', 'Bag'],
                        'illustration_key' => 'chair',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Guru"?',
                        'english_text' => 'Teacher',
                        'phonetic_hint' => '/ˈtiː.tʃər/ · Orang yang mengajar kita di sekolah',
                        'options' => ['Teacher', 'Garden', 'Bottle', 'Paper'],
                        'illustration_key' => 'teacher',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Selamat pagi guru"',
                        'english_text' => 'Good morning teacher',
                        'phonetic_hint' => 'Sapaan pagi: Good morning + orang yang disapa',
                        'options' => ['Good', 'morning', 'teacher', 'night'],
                        'illustration_key' => 'sun',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Ini adalah buku saya"',
                        'english_text' => 'This is my book',
                        'phonetic_hint' => 'Pola tunjuk tunggal: This is + kepemilikan (my book)',
                        'options' => ['This', 'is', 'my', 'book', 'are'],
                        'illustration_key' => 'book',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Saya punya pensil merah"',
                        'english_text' => 'I have a red pencil',
                        'phonetic_hint' => 'Dalam bahasa Inggris, warna (red) diletakkan sebelum benda (pencil)',
                        'options' => ['I', 'have', 'a', 'red', 'pencil', 'sleep'],
                        'illustration_key' => 'pencil',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Silakan duduk di kursi"',
                        'english_text' => 'Please sit on the chair',
                        'phonetic_hint' => 'Kalimat sopan diawali kata Please + kata kerja dasar (sit)',
                        'options' => ['Please', 'sit', 'on', 'the', 'chair', 'fly'],
                        'illustration_key' => 'chair',
                    ],
                ],
            ],
            [
                'grade' => 2,
                'title' => 'Animals & Nature',
                'subtitle' => 'Mengenal hewan jinak, burung, ikan, dan pepohonan',
                'theme_color' => '#157A58',
                'icon_key' => 'leaf',
                'sort_order' => 2,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Kucing"?',
                        'english_text' => 'Cat',
                        'phonetic_hint' => '/kæt/ · Hewan berbulu lembut yang suka mengeong',
                        'options' => ['Cat', 'Fish', 'Tree', 'Cloud'],
                        'illustration_key' => 'cat',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Burung"?',
                        'english_text' => 'Bird',
                        'phonetic_hint' => '/bɜːrd/ · Hewan bersayap yang terbang di langit',
                        'options' => ['Bird', 'Horse', 'Stone', 'River'],
                        'illustration_key' => 'bird',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Ikan"?',
                        'english_text' => 'Fish',
                        'phonetic_hint' => '/fɪʃ/ · Hewan yang bernapas dan berenang di air',
                        'options' => ['Fish', 'Rabbit', 'Flower', 'Grass'],
                        'illustration_key' => 'fish',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Pohon"?',
                        'english_text' => 'Tree',
                        'phonetic_hint' => '/triː/ · Tumbuhan tinggi berbatang kayu dan berdaun rimbun',
                        'options' => ['Tree', 'Duck', 'Moon', 'Sand'],
                        'illustration_key' => 'tree',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Kucing itu tidur di atas keset"',
                        'english_text' => 'The cat sleeps on the mat',
                        'phonetic_hint' => 'Subjek tunggal (The cat) memakai kata kerja +s (sleeps)',
                        'options' => ['The', 'cat', 'sleeps', 'on', 'the', 'mat', 'swim'],
                        'illustration_key' => 'cat',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Seekor burung kecil bisa terbang"',
                        'english_text' => 'A little bird can fly',
                        'phonetic_hint' => 'Kata bantu can diikuti kata kerja dasar (fly)',
                        'options' => ['A', 'little', 'bird', 'can', 'fly', 'heavy'],
                        'illustration_key' => 'bird',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Ikan berenang di air jernih"',
                        'english_text' => 'Fish swim in clear water',
                        'phonetic_hint' => 'Sifat (clear = jernih) mendahului kata benda (water = air)',
                        'options' => ['Fish', 'swim', 'in', 'clear', 'water', 'climb'],
                        'illustration_key' => 'fish',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Pohon hijau itu tinggi"',
                        'english_text' => 'That green tree is tall',
                        'phonetic_hint' => 'Kata tunjuk jauh tunggal: That + benda + is + sifat',
                        'options' => ['That', 'green', 'tree', 'is', 'tall', 'are'],
                        'illustration_key' => 'tree',
                    ],
                ],
            ],
            [
                'grade' => 3,
                'title' => 'Food & Healthy Drinks',
                'subtitle' => 'Kosakata makanan sehat, buah, dan kalimat sarapan',
                'theme_color' => '#D84A2A',
                'icon_key' => 'apple',
                'sort_order' => 3,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Apel"?',
                        'english_text' => 'Apple',
                        'phonetic_hint' => '/ˈæp.əl/ · Buah manis berwarna merah atau hijau',
                        'options' => ['Apple', 'Bread', 'Soup', 'Spoon'],
                        'illustration_key' => 'apple',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Susu"?',
                        'english_text' => 'Milk',
                        'phonetic_hint' => '/mɪlk/ · Minuman putih bergizi untuk tulang',
                        'options' => ['Milk', 'Plate', 'Salt', 'Carrot'],
                        'illustration_key' => 'milk',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Roti"?',
                        'english_text' => 'Bread',
                        'phonetic_hint' => '/bred/ · Makanan panggang dari tepung gandum',
                        'options' => ['Bread', 'Juice', 'Fork', 'Onion'],
                        'illustration_key' => 'bread',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Nasi"?',
                        'english_text' => 'Rice',
                        'phonetic_hint' => '/raɪs/ · Makanan pokok sehari-hari di Indonesia',
                        'options' => ['Rice', 'Cheese', 'Glass', 'Lemon'],
                        'illustration_key' => 'rice',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Saya minum susu hangat setiap pagi"',
                        'english_text' => 'I drink warm milk every morning',
                        'phonetic_hint' => 'Pola Simple Present: Subject (I) + Verb (drink) + Object + Waktu',
                        'options' => ['I', 'drink', 'warm', 'milk', 'every', 'morning', 'run'],
                        'illustration_key' => 'milk',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Dia makan sebuah apel merah"',
                        'english_text' => 'She eats a red apple',
                        'phonetic_hint' => 'Subjek She memakai kata kerja +s (eats)',
                        'options' => ['She', 'eats', 'a', 'red', 'apple', 'eat'],
                        'illustration_key' => 'apple',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Kami makan nasi untuk makan siang"',
                        'english_text' => 'We eat rice for lunch',
                        'phonetic_hint' => 'Subjek jamak We memakai kata kerja dasar (eat)',
                        'options' => ['We', 'eat', 'rice', 'for', 'lunch', 'drinks'],
                        'illustration_key' => 'rice',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Ibu saya memanggang roti segar"',
                        'english_text' => 'My mother bakes fresh bread',
                        'phonetic_hint' => 'My mother (tunggal) + bakes + fresh bread',
                        'options' => ['My', 'mother', 'bakes', 'fresh', 'bread', 'wash'],
                        'illustration_key' => 'bread',
                    ],
                ],
            ],
            [
                'grade' => 4,
                'title' => 'Family & Daily Routines',
                'subtitle' => 'Anggota keluarga, waktu, dan kebiasaan sehari-hari',
                'theme_color' => '#1D5B79',
                'icon_key' => 'clock',
                'sort_order' => 4,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Jam Dinding"?',
                        'english_text' => 'Clock',
                        'phonetic_hint' => '/klɒk/ · Penunjuk waktu yang dipasang di dinding',
                        'options' => ['Clock', 'Pillow', 'Mirror', 'Towel'],
                        'illustration_key' => 'clock',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Sepeda"?',
                        'english_text' => 'Bicycle',
                        'phonetic_hint' => '/ˈbaɪ.sɪ.kəl/ · Kendaraan roda dua yang dikayuh',
                        'options' => ['Bicycle', 'Blanket', 'Candle', 'Broom'],
                        'illustration_key' => 'bicycle',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Tas Ransel"?',
                        'english_text' => 'Backpack',
                        'phonetic_hint' => '/ˈbæk.pæk/ · Tas punggung untuk membawa buku sekolah',
                        'options' => ['Backpack', 'Curtain', 'Teapot', 'Slipper'],
                        'illustration_key' => 'backpack',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Keluarga"?',
                        'english_text' => 'Family',
                        'phonetic_hint' => '/ˈfæm.əl.i/ · Ayah, ibu, dan anak-anak di rumah',
                        'options' => ['Family', 'Kitchen', 'Window', 'Helmet'],
                        'illustration_key' => 'family',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Saya bangun tidur pada pukul enam"',
                        'english_text' => 'I wake up at six',
                        'phonetic_hint' => 'Preposisi waktu jam selalu memakai kata at (at six)',
                        'options' => ['I', 'wake', 'up', 'at', 'six', 'under'],
                        'illustration_key' => 'clock',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Kakak laki-laki saya mengendarai sepeda birunya"',
                        'english_text' => 'My brother rides his blue bicycle',
                        'phonetic_hint' => 'My brother + rides + his blue bicycle',
                        'options' => ['My', 'brother', 'rides', 'his', 'blue', 'bicycle', 'cook'],
                        'illustration_key' => 'bicycle',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Kami membaca cerita bersama pada malam hari"',
                        'english_text' => 'We read stories together at night',
                        'phonetic_hint' => 'Ungkapan waktu malam hari dalam bahasa Inggris: at night',
                        'options' => ['We', 'read', 'stories', 'together', 'at', 'night', 'reads'],
                        'illustration_key' => 'book',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Dia memasukkan bukunya ke dalam tas ransel"',
                        'english_text' => 'She puts her books in the backpack',
                        'phonetic_hint' => 'She + puts + her books + in the backpack',
                        'options' => ['She', 'puts', 'her', 'books', 'in', 'the', 'backpack'],
                        'illustration_key' => 'backpack',
                    ],
                ],
            ],
            [
                'grade' => 5,
                'title' => 'Public Places & Directions',
                'subtitle' => 'Tempat umum di kota dan petunjuk arah sederhana',
                'theme_color' => '#8A5A19',
                'icon_key' => 'compass',
                'sort_order' => 5,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Perpustakaan"?',
                        'english_text' => 'Library',
                        'phonetic_hint' => '/ˈlaɪ.brər.i/ · Tempat meminjam dan membaca buku',
                        'options' => ['Library', 'Bakery', 'Airport', 'Stadium'],
                        'illustration_key' => 'library',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Rumah Sakit"?',
                        'english_text' => 'Hospital',
                        'phonetic_hint' => '/ˈhɒs.pɪ.təl/ · Tempat dokter dan perawat merawat pasien',
                        'options' => ['Hospital', 'Cinema', 'Harbor', 'Museum'],
                        'illustration_key' => 'hospital',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Pasar"?',
                        'english_text' => 'Market',
                        'phonetic_hint' => '/ˈmɑːr.kɪt/ · Tempat jual beli sayur, buah, dan kebutuhan',
                        'options' => ['Market', 'Bridge', 'Forest', 'Island'],
                        'illustration_key' => 'market',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Jembatan"?',
                        'english_text' => 'Bridge',
                        'phonetic_hint' => '/brɪdʒ/ · Penghubung jalan di atas sungai',
                        'options' => ['Bridge', 'Station', 'Office', 'Post'],
                        'illustration_key' => 'bridge',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Perpustakaan itu berada di sebelah sekolah kami"',
                        'english_text' => 'The library is next to our school',
                        'phonetic_hint' => 'Preposisi lokasi "di sebelah": next to',
                        'options' => ['The', 'library', 'is', 'next', 'to', 'our', 'school', 'between'],
                        'illustration_key' => 'library',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Para dokter bekerja di rumah sakit kota"',
                        'english_text' => 'Doctors work at the city hospital',
                        'phonetic_hint' => 'Subjek jamak (Doctors) memakai kata kerja tanpa -s (work)',
                        'options' => ['Doctors', 'work', 'at', 'the', 'city', 'hospital', 'works'],
                        'illustration_key' => 'hospital',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Nenek saya membeli buah segar di pasar"',
                        'english_text' => 'My grandmother buys fresh fruit at the market',
                        'phonetic_hint' => 'My grandmother + buys + fresh fruit + at the market',
                        'options' => ['My', 'grandmother', 'buys', 'fresh', 'fruit', 'at', 'the', 'market'],
                        'illustration_key' => 'market',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Berjalanlah menyeberangi jembatan dengan hati-hati"',
                        'english_text' => 'Walk across the bridge carefully',
                        'phonetic_hint' => 'Kata keterangan cara (carefully) diletakkan di akhir kalimat',
                        'options' => ['Walk', 'across', 'the', 'bridge', 'carefully', 'under'],
                        'illustration_key' => 'bridge',
                    ],
                ],
            ],
            [
                'grade' => 6,
                'title' => 'Hobbies & Future Dreams',
                'subtitle' => 'Minat, sains, musik, dan cita-cita masa depan',
                'theme_color' => '#3B3468',
                'icon_key' => 'globe',
                'sort_order' => 6,
                'questions' => [
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Ilmu Pengetahuan / Sains"?',
                        'english_text' => 'Science',
                        'phonetic_hint' => '/ˈsaɪ.əns/ · Pelajaran tentang alam, eksperimen, dan penemuan',
                        'options' => ['Science', 'History', 'Painting', 'Sports'],
                        'illustration_key' => 'science',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Gitar"?',
                        'english_text' => 'Guitar',
                        'phonetic_hint' => '/ɡɪˈtɑːr/ · Alat musik berdawai yang dipetik',
                        'options' => ['Guitar', 'Whistle', 'Canvas', 'Trophy'],
                        'illustration_key' => 'guitar',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Kamera"?',
                        'english_text' => 'Camera',
                        'phonetic_hint' => '/ˈkæm.rə/ · Alat untuk memotret gambar dan pemandangan',
                        'options' => ['Camera', 'Compass', 'Lantern', 'Notebook'],
                        'illustration_key' => 'camera',
                    ],
                    [
                        'game_type' => 'vocab',
                        'prompt_id' => 'Apa bahasa Inggris dari "Bola Dunia"?',
                        'english_text' => 'Globe',
                        'phonetic_hint' => '/ɡləʊb/ · Tiruan bumi berbentuk bulat dengan peta negara',
                        'options' => ['Globe', 'Medal', 'Racket', 'Ticket'],
                        'illustration_key' => 'globe',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Dia berlatih bermain gitar setiap akhir pekan"',
                        'english_text' => 'He practices playing the guitar every weekend',
                        'phonetic_hint' => 'Kata kerja practice diikuti bentuk Verb-ing (playing)',
                        'options' => ['He', 'practices', 'playing', 'the', 'guitar', 'every', 'weekend'],
                        'illustration_key' => 'guitar',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Saya ingin belajar sains di masa depan"',
                        'english_text' => 'I want to study science in the future',
                        'phonetic_hint' => 'Pola cita-cita: want + to + kata kerja dasar (study)',
                        'options' => ['I', 'want', 'to', 'study', 'science', 'in', 'the', 'future'],
                        'illustration_key' => 'science',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Dia memotret burung dengan kamera kecil"',
                        'english_text' => 'She takes photos of birds with a small camera',
                        'phonetic_hint' => 'Memotret dalam bahasa Inggris: take photos',
                        'options' => ['She', 'takes', 'photos', 'of', 'birds', 'with', 'a', 'small', 'camera'],
                        'illustration_key' => 'camera',
                    ],
                    [
                        'game_type' => 'sentence',
                        'prompt_id' => 'Susun menjadi bahasa Inggris: "Bahasa Inggris membantu kita berkomunikasi di seluruh dunia"',
                        'english_text' => 'English helps us communicate around the world',
                        'phonetic_hint' => 'help + objek (us) + kata kerja dasar (communicate)',
                        'options' => ['English', 'helps', 'us', 'communicate', 'around', 'the', 'world'],
                        'illustration_key' => 'globe',
                    ],
                ],
            ],
        ];

        $created = [];

        foreach ($curriculum as $unitData) {
            $questions = $unitData['questions'];
            unset($unitData['questions']);

            $vocabLines = collect($questions)
                ->where('game_type', 'vocab')
                ->map(fn (array $q) => "• {$q['english_text']} — ".($q['phonetic_hint'] ?? $q['prompt_id']))
                ->implode("\n");

            $sentenceLines = collect($questions)
                ->where('game_type', 'sentence')
                ->map(fn (array $q) => "• \"{$q['english_text']}\" ({$q['prompt_id']})")
                ->implode("\n");

            $unit = Unit::create($unitData + [
                'owner_id' => null,
                'classroom_id' => null,
                'semester' => ((int) $unitData['grade']) % 2 === 1 ? 1 : 2,
                'level' => ((int) $unitData['grade']) <= 2 ? 'basic' : (((int) $unitData['grade']) <= 4 ? 'intermediate' : 'advanced'),
                'summary_notes' => "Fokus pembelajaran topik {$unitData['title']}: pelafalan kosakata inti dan penyusunan kalimat Bahasa Inggris sehari-hari.",
                'is_locked' => false,
            ]);

            foreach ($questions as $index => $q) {
                Question::create($q + [
                    'unit_id' => $unit->id,
                    'sort_order' => $index + 1,
                ]);
            }

            UnitMaterial::create([
                'unit_id' => $unit->id,
                'title' => 'Daftar Kosakata Inti (Key Vocabulary)',
                'material_type' => 'note',
                'content' => $vocabLines,
                'sort_order' => 1,
            ]);

            UnitMaterial::create([
                'unit_id' => $unit->id,
                'title' => 'Pola Kalimat & Percakapan (Sentence Patterns)',
                'material_type' => 'note',
                'content' => $sentenceLines,
                'sort_order' => 2,
            ]);

            $created[$unit->grade] = $unit->load(['questions', 'materials']);
        }

        return $created;
    }

    /**
     * @param  array<int, Unit>  $templateUnits
     */
    private function seedDemoHierarchy(array $templateUnits): void
    {
        User::updateOrCreate(
            ['email' => 'admin@linguaplay.id'],
            [
                'name' => 'Admin LinguaPlay',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'school_id' => null,
                'student_id' => null,
            ]
        );

        $school = School::updateOrCreate(
            ['name' => 'SD Nusantara Ceria'],
            [
                'subscription_status' => 'active',
                'subscription_until' => now()->addYear()->toDateString(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'sekolah@linguaplay.id'],
            [
                'name' => 'Kepala SD Nusantara Ceria',
                'password' => Hash::make('password123'),
                'role' => 'school',
                'school_id' => $school->id,
                'student_id' => null,
            ]
        );

        $teacher = User::updateOrCreate(
            ['email' => 'guru@linguaplay.id'],
            [
                'name' => 'Ms. Rina Kartika',
                'password' => Hash::make('password123'),
                'role' => 'teacher',
                'school_id' => $school->id,
                'student_id' => null,
            ]
        );

        $classroom = Classroom::updateOrCreate(
            ['class_code' => '4829'],
            [
                'teacher_id' => $teacher->id,
                'name' => 'Kelas 4A English',
                'grade' => 4,
                'is_active' => true,
            ]
        );

        Unit::where('owner_id', $teacher->id)->delete();

        $teacherUnits = [];
        foreach ([3, 4] as $grade) {
            if (! isset($templateUnits[$grade])) {
                continue;
            }

            $source = $templateUnits[$grade];
            $copy = Unit::create([
                'owner_id' => $teacher->id,
                'classroom_id' => null,
                'grade' => $source->grade,
                'semester' => $source->semester,
                'level' => $source->level,
                'title' => $source->title,
                'subtitle' => $source->subtitle,
                'theme_color' => $source->theme_color,
                'icon_key' => $source->icon_key,
                'video_url' => $source->video_url,
                'summary_notes' => $source->summary_notes,
                'sort_order' => $source->sort_order,
                'is_locked' => false,
            ]);

            foreach ($source->questions as $q) {
                Question::create([
                    'unit_id' => $copy->id,
                    'game_type' => $q->game_type,
                    'prompt_id' => $q->prompt_id,
                    'english_text' => $q->english_text,
                    'phonetic_hint' => $q->phonetic_hint,
                    'options' => $q->options,
                    'illustration_key' => $q->illustration_key,
                    'sort_order' => $q->sort_order,
                ]);
            }

            foreach ($source->materials as $m) {
                UnitMaterial::create([
                    'unit_id' => $copy->id,
                    'title' => $m->title,
                    'material_type' => $m->material_type,
                    'content' => $m->content,
                    'file_url' => $m->file_url,
                    'sort_order' => $m->sort_order,
                ]);
            }

            $teacherUnits[$grade] = $copy->load(['questions', 'materials']);
        }

        $studentNames = [
            1 => 'Budi Pratama',
            2 => 'Sari Lestari',
            3 => 'Andi Wijaya',
            4 => 'Nadia Putri',
            5 => 'Fajar Nugroho',
        ];

        $students = [];
        foreach ($studentNames as $roll => $studentName) {
            $students[$roll] = Student::updateOrCreate(
                ['classroom_id' => $classroom->id, 'roll_number' => $roll],
                ['name' => $studentName]
            );

            Attendance::updateOrCreate(
                [
                    'classroom_id' => $classroom->id,
                    'student_id' => $students[$roll]->id,
                    'attendance_date' => now()->toDateString(),
                ],
                [
                    'status' => $roll === 5 ? 'izin' : 'hadir',
                    'note' => $roll === 5 ? 'Izin kegiatan keluarga' : null,
                ]
            );
        }

        $budi = $students[1];

        User::updateOrCreate(
            ['email' => 'wali@linguaplay.id'],
            [
                'name' => 'Orang Tua Budi',
                'password' => Hash::make('password123'),
                'role' => 'parent',
                'school_id' => $school->id,
                'student_id' => $budi->id,
            ]
        );

        GameSession::where('classroom_id', $classroom->id)->delete();

        if (isset($teacherUnits[4])) {
            $u4 = $teacherUnits[4];
            $vocabQs = $u4->questions->where('game_type', 'vocab')->values();
            $sentQs = $u4->questions->where('game_type', 'sentence')->values();

            GameSession::create([
                'classroom_id' => $classroom->id,
                'student_id' => $budi->id,
                'unit_id' => $u4->id,
                'unit_title' => $u4->title,
                'game_type' => 'vocab',
                'correct_count' => 4,
                'total_questions' => 4,
                'score_points' => 400,
                'details' => $vocabQs->map(fn (Question $q) => [
                    'q' => $q->id,
                    'en' => $q->english_text,
                    'id_text' => $q->prompt_id,
                    'ok' => true,
                ])->all(),
                'created_at' => now()->subDays(1),
                'updated_at' => now()->subDays(1),
            ]);

            GameSession::create([
                'classroom_id' => $classroom->id,
                'student_id' => $budi->id,
                'unit_id' => $u4->id,
                'unit_title' => $u4->title,
                'game_type' => 'sentence',
                'correct_count' => 3,
                'total_questions' => 4,
                'score_points' => 320,
                'details' => $sentQs->values()->map(fn (Question $q, int $idx) => [
                    'q' => $q->id,
                    'en' => $q->english_text,
                    'id_text' => $q->prompt_id,
                    'ok' => $idx !== 3,
                ])->all(),
                'created_at' => now()->subHours(5),
                'updated_at' => now()->subHours(5),
            ]);

            GameSession::create([
                'classroom_id' => $classroom->id,
                'student_id' => $students[2]->id,
                'unit_id' => $u4->id,
                'unit_title' => $u4->title,
                'game_type' => 'sentence',
                'correct_count' => 4,
                'total_questions' => 4,
                'score_points' => 420,
                'details' => $sentQs->map(fn (Question $q) => [
                    'q' => $q->id,
                    'en' => $q->english_text,
                    'id_text' => $q->prompt_id,
                    'ok' => true,
                ])->all(),
                'created_at' => now()->subHours(3),
                'updated_at' => now()->subHours(3),
            ]);
        }
    }
}
