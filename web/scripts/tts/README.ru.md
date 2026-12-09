# Конвейер озвучки уроков

[English](README.md) · Русский

Скрипт `render.py` озвучивает записи языкового курса моделью Kokoro-82M и пишет файлы Ogg Opus вместе с JSON-спутниками в каталог `web/public/media/<course>/audio/`. В спутнике лежат пики звуковой волны и тайминги реплик и слов, а читает эти файлы проигрыватель из `web/src/engine/audio`. Готовые файлы хранятся в репозитории вместе с курсом, как картинки уроков, поэтому сборка сайта модель не запускает.

Основные голоса школы — `bf_emma` и `bm_george`, британские голоса Kokoro-82M, веса которой распространяются по лицензии Apache-2.0 ([hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)). Английская часть Kokoro, библиотека misaki (тоже Apache-2.0), для слов, которых нет в её словаре, обращается к espeak-ng. Программа espeak-ng распространяется по лицензии GPL-3.0 и работает здесь только как инструмент сборки, на сайт она не попадает.

## Как запустить

Конвейер запускается в кластере воркшопов, а не на ноутбуке. В поде с Python 3.12 выполните:

```sh
apt-get install -y ffmpeg espeak-ng
pip install --index-url https://download.pytorch.org/whl/cpu torch
pip install "kokoro>=0.9.4" soundfile numpy
python render.py web/src/blocks/en-b1/audio.json web/public/media/en-b1/audio
```

При первом запуске скрипт скачивает модель с Hugging Face, это около 330 МБ. Запись, в спутнике которой уже стоит хеш её нынешних голосов и текстов, пропускается, поэтому повторный запуск озвучивает только изменившееся. Ключ `--only <ids>` озвучивает выбранные записи, а `--force` озвучивает всё заново.

## Файл-спутник

```json
{ "id": "dict-1", "hash": "<sha256 of voice|speed|text per line>", "engine": "kokoro-82M", "synthetic": true,
  "duration": 4.3, "peaksPerSecond": 50, "peaks": [0, 12, 180, …],
  "lines": [{ "speaker": "george", "voice": "bm_george", "text": "…", "s": 0.15, "e": 4.15 }],
  "words": [{ "w": "I", "s": 0.375, "e": 0.5, "line": 0 }, …] }
```

Тайминги слов берутся из предсказанных Kokoro длительностей, то есть из полей `start_ts` и `end_ts` каждого токена. Тест `web/tests/english-school.test.ts` падает, если у записи из манифеста нет файла или её текст изменили после озвучки.
