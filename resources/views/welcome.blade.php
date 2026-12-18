<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="theme-color" content="#16263E">
        <meta name="description" content="LinguaPlay — Game pembelajaran Bahasa Inggris interaktif dengan Tebak Kosakata, Susun Kalimat, dan Suara Pengucapan.">

        <title>{{ config('app.name', 'LinguaPlay') }} — Belajar Bahasa Inggris Interaktif</title>

        <link rel="icon" type="image/png" href="/images/penguin-avatar.png">
        <link rel="manifest" href="/manifest.webmanifest">

        @fonts
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
    </head>
    <body class="bg-[#FBF8F1] text-[#16263E] antialiased min-h-screen">
        <div id="app"></div>
    </body>
</html>
