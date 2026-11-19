FROM python:3.14.10-slim

# Without fribidi, Pillow can't place separate combining accents correctly.
# ffmpeg encodes the frames and audio into the MP4.
RUN apt-get update && apt-get install -y --no-install-recommends libfribidi0 ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Same place relative to the code as in the repo, two folders up from /app.
COPY --from=tokens tokens.json /packages/tokens/tokens.json

CMD ["pytest"]
