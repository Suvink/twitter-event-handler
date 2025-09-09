# Simplified Twitter Hashtag Monitor

A super simple version of the Twitter hashtag monitor for blog tutorials. This single-file implementation contains all the core functionality in just ~150 lines of code!

## 🎯 What It Does

1. **Receives Twitter webhooks** when someone mentions your hashtags
2. **Analyzes sentiment** using Google Cloud Natural Language API
3. **Sends notifications** to Google Chat with tweet details and sentiment

## 🚀 Quick Start

### Prerequisites
- Node.js installed
- Google Cloud account with Natural Language API enabled
- Google Chat space with webhook configured
- Twitter Developer account (for webhook setup)

### Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your actual credentials
```

3. **Set your target hashtags** in `index.js`:
```javascript
targetHashtags: ['brandname', 'yourproduct'], // Change these!
```

4. **Start the server:**
```bash
npm start
```

## 🔧 Configuration

Edit the `CONFIG` object in `index.js`:

```javascript
const CONFIG = {
  googleChatWebhookUrl: 'YOUR_GOOGLE_CHAT_WEBHOOK_URL',
  googleCloudProjectId: 'your-project-id',
  targetHashtags: ['brandname', 'yourproduct'], // Your hashtags here
};
```

## 📡 API Endpoints

- `POST /webhook/twitter` - Receives Twitter webhook events
- `GET /webhook/twitter?crc_token=xxx` - Twitter webhook challenge
- `GET /health` - Health check
- `GET /` - Service info

## 🧪 Testing

Test with a sample webhook payload:

```bash
curl -X POST http://localhost:3000/webhook/twitter \
  -H "Content-Type: application/json" \
  -d '{
    "for_user_id": "123456789",
    "tweet_events": [{
      "id": "1234567890",
      "text": "This is amazing! #brandname",
      "author_id": "987654321"
    }]
  }'
```

## 📝 How It Works

1. **Webhook receives** Twitter event
2. **Extracts hashtags** from tweet text using regex
3. **Filters tweets** that contain target hashtags
4. **Calls Google Cloud** to analyze sentiment
5. **Formats message** with emoji and tweet details
6. **Sends to Google Chat** via webhook

## 💬 Sample Google Chat Message

```
🐦 New Tweet Alert!

📝 Tweet: "This is amazing! #brandname"
👤 Author: @username
😊 Sentiment: POSITIVE (Score: 0.8)
📊 Confidence: 0.9
🔗 Link: https://twitter.com/...

⏰ 8/21/2025, 10:30:00 AM
```

## 🔑 Key Features

- **Single file** - Everything in one `index.js` file
- **Minimal dependencies** - Only 3 npm packages
- **Simple configuration** - Just edit the CONFIG object
- **Clear logging** - See exactly what's happening
- **Error handling** - Won't crash on API failures

## 🚀 Next Steps

To make this production-ready:

1. Add proper environment variable handling
2. Implement rate limiting
3. Add database storage for tweet history
4. Include proper error notifications
5. Add authentication for webhook security

## 📁 Project Structure

```
simplified-bot/
├── index.js          # Main application (everything in one file!)
├── package.json      # Dependencies
├── .env.example      # Configuration template
└── README.md         # This file
```

Perfect for learning and blog tutorials! 🎓