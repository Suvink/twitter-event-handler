# How I Upgraded My Twitter Bot with Smart Sentiment Analysis (The Missing Piece!) 🐦✨

*A few weeks ago, I wrote about [building a Twitter bot that monitors hashtags and sends notifications to Google Chat](https://dev.to/suvink/i-built-a-twitter-bot-so-i-dont-have-to-check-twitter-every-5-minutes-1a0g). It was awesome! My bot was dutifully finding tweets about my product and sending them to my team's chat. But then I realized something was missing...*

## The Problem with My Previous Solution 🤔

My original Twitter bot was working perfectly. Every 15 minutes, it would:
- Search for tweets containing my hashtag
- Find the most recent tweet
- Send a nicely formatted notification to Google Chat

Here's what those notifications looked like:
```
🐦 New Tweet Found!

*Hashtag:* #myproduct
*Author:* @some_user
*Tweet:* "Just tried #myproduct today"
*Metrics:* ❤️ 5 | 🔁 2 | 💬 1
```

But here's the thing - I was still drowning, just in a different way. Instead of manually checking Twitter every 5 minutes, I was now manually reading every single tweet notification to figure out:

> "Just tried #myproduct today" - Is this good or bad?
> 
> "#myproduct is literally the worst thing ever created" - Definitely bad!
> 
> "#myproduct changed my life completely" - This could be amazing or terrible...

**I needed to know the sentiment!** Was this tweet praising my product or roasting it? Should I celebrate or start damage control?

That's when I decided to build this sentiment analysis webhook - the missing piece that would make my Twitter monitoring truly intelligent.

## The Evolution: From Basic Monitoring to Smart Analysis

Instead of rebuilding my entire system, I decided to create a separate webhook service that would:
- Receive tweet data from my existing scheduler (the one I built in my previous post)
- Analyze the emotional tone of each tweet using Google Cloud AI
- Send enhanced notifications with sentiment scores to Google Chat
- Keep all the engagement metrics but add the emotional context I was missing

Think of it as upgrading your Twitter bot from having just "eyes" (finding tweets) to having "emotional intelligence" (understanding how people feel).

## The New Architecture

Here's how my complete system works now:

```
[Scheduled Twitter Monitor] → [Smart Sentiment Webhook] → [Enhanced Google Chat Notifications]
     (from previous blog)           (this new service)         (with sentiment analysis)
```

1. **My original Twitter bot** (running on Choreo every 15 minutes) finds tweets with my hashtag
2. **Instead of directly posting to Google Chat**, it now sends the tweet data to this new webhook
3. **The webhook analyzes sentiment** using Google Cloud's Natural Language API
4. **Enhanced notifications** go to Google Chat with sentiment scores and confidence levels

The beauty is that I didn't have to throw away my existing work - I just enhanced it!

## What We're Actually Building

This webhook service will:
- Receive tweet data from my existing scheduler
- Analyze the emotional tone of each tweet using AI  
- Send me beautiful, color-coded notifications in Google Chat
- Include engagement metrics AND sentiment scores
- Help me prioritize which tweets need immediate attention

Now when I get a notification, I instantly know:
- 😊 **POSITIVE (0.8)** - Time to celebrate and maybe share it!
- 😞 **NEGATIVE (-0.6)** - Better investigate and respond quickly
- 😐 **NEUTRAL (0.1)** - Just informational, no action needed

## The Architecture (I Promise It's Simpler Than It Looks!)

Here's how the whole system works:

```
Your Tweet Scheduler → Our Smart Webhook → Google Cloud AI → Formatted Google Chat Message
```

1. Your existing scheduler finds tweets and POSTs them to our webhook
2. Our webhook receives the raw tweet data
3. We send the tweet text to Google Cloud's Natural Language API
4. The AI tells us: "This is 80% positive" or "This is very negative"
5. We format everything nicely and send it to Google Chat

The beauty is that this webhook doesn't replace your existing system - it enhances it.

## Let's Build This Thing! 🛠️

### Step 1: Setting Up Our Project

First, let's create a new directory for our project. I like to keep my projects organized, so:

```bash
mkdir twitter-sentiment-webhook
cd twitter-sentiment-webhook
```

Now, let's initialize our Node.js project:

```bash
npm init -y
```

This creates a basic `package.json` file. The `-y` flag just says "yes" to all the default questions, which saves time.

Next, we need to install our dependencies. I kept this super minimal - only three packages:

```bash
npm install express axios @google-cloud/language
```

Let me explain why I chose each one:
- **Express**: This is our web server. It's lightweight and perfect for webhooks
- **Axios**: For making HTTP requests to Google Chat. I could use the built-in `fetch`, but axios has better error handling
- **@google-cloud/language**: Google's official SDK for sentiment analysis. Much easier than calling their REST API directly

### Step 2: Creating Our Main Server File

Create a new file called `index.js`. This will be the heart of our application:

```javascript
const express = require("express");
const axios = require("axios");
const { LanguageServiceClient } = require("@google-cloud/language");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.listen(port, () => {
    console.log(`Sentiment analysis service running on port ${port}`);
    console.log(`Webhook URL: http://localhost:${port}/webhook/twitter`);
});
```

At this point, if you run `node index.js`, you should see your server start up. It won't do much yet, but it's a start!

### Step 3: Configuration Setup

Now let's add our configuration. You'll need two things:
1. A Google Chat webhook URL (I'll show you how to get this later)
2. Google Cloud credentials for sentiment analysis

Add this after your imports:

```javascript
const CONFIG = {
    googleChatWebhookUrl: process.env.GOOGLE_CHAT_WEBHOOK_URL || 
        "your-google-chat-webhook-url-here",
};

// Initialize Google Cloud Language client
const languageClient = new LanguageServiceClient({
    projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
    keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    // For development, you can also use an API key:
    // apiKey: "your-api-key-here"
});
```

**Important**: Never hardcode your actual webhook URLs or API keys in your code! I'm showing hardcoded values here for the tutorial, but in real life, always use environment variables.

### Step 4: The Sentiment Analysis Magic 🧠

This is where things get interesting. Google's Natural Language API returns a score between -1 and 1:
- **-1**: Very negative (like "This is terrible!")
- **0**: Neutral (like "I bought a product today")
- **+1**: Very positive (like "This is amazing!")

Here's my implementation:

```javascript
async function analyzeSentiment(text) {
    try {
        const [response] = await languageClient.analyzeSentiment({
            document: {
                content: text,
                type: "PLAIN_TEXT",
            },
        });

        const sentiment = response.documentSentiment;
        const score = sentiment.score || 0;
        const magnitude = sentiment.magnitude || 0;

        // I use 0.25 as my threshold to avoid being too sensitive
        let sentimentLabel = "NEUTRAL";
        if (score > 0.25) sentimentLabel = "POSITIVE";
        else if (score < -0.25) sentimentLabel = "NEGATIVE";

        return {
            sentiment: sentimentLabel,
            score: Math.round(score * 100) / 100,
            confidence: Math.round(magnitude * 100) / 100,
        };
    } catch (error) {
        console.error("Sentiment analysis failed:", error);
        // Always return something, even if the API fails
        return { sentiment: "NEUTRAL", score: 0, confidence: 0 };
    }
}
```

**Pro tip**: I chose 0.25 as my threshold after testing with real tweets. A score of 0.1 might just be slightly positive language, but 0.25+ usually indicates genuinely positive sentiment.

### Step 5: Creating Beautiful Google Chat Messages 💬

Nobody wants to receive boring plain text notifications. I spent some time making these messages actually useful and visually appealing:

```javascript
async function sendToGoogleChat(tweetData, sentimentData) {
    // Choose emoji based on sentiment
    const emoji = sentimentData.sentiment === "POSITIVE" ? "😊" : 
                  sentimentData.sentiment === "NEGATIVE" ? "😞" : "😐";
    
    // I like to add some color coding with different emojis for quick scanning
    const alertEmoji = sentimentData.sentiment === "NEGATIVE" ? "🚨" : 
                       sentimentData.sentiment === "POSITIVE" ? "🎉" : "📄";

    const message = {
        text: `${alertEmoji} *Tweet Alert - ${sentimentData.sentiment}*

📝 *Tweet:* "${tweetData.text}"
👤 *Author:* @${tweetData.author}
${emoji} *Sentiment:* ${sentimentData.sentiment} (Score: ${sentimentData.score})
📊 *Confidence:* ${sentimentData.confidence}
🔗 *Link:* ${tweetData.url}
⏰ *Posted:* ${new Date(tweetData.created_at).toLocaleString()}

📈 *Engagement:*
❤️ Likes: ${tweetData.metrics?.like_count || 0}
🔄 Retweets: ${tweetData.metrics?.retweet_count || 0}
💬 Replies: ${tweetData.metrics?.reply_count || 0}
📰 Quotes: ${tweetData.metrics?.quote_count || 0}`,
    };

    try {
        await axios.post(CONFIG.googleChatWebhookUrl, message);
        console.log(`✅ Sent ${sentimentData.sentiment} tweet notification to Google Chat`);
        return true;
    } catch (error) {
        console.error("❌ Failed to send Google Chat notification:", error.message);
        return false;
    }
}
```

I added timestamps and better emoji indicators because when you're monitoring multiple channels, you need to quickly identify which tweets need immediate attention.

### Step 6: The Main Webhook Endpoint 🎯

This is where your existing tweet scheduler will send data. I designed it to handle both single tweets and batches:

```javascript
app.post("/webhook/twitter", async (req, res) => {
    console.log("📨 Received webhook event");

    try {
        const payload = req.body;

        // Validate that we have data to process
        if (!payload.data || payload.data.length === 0) {
            console.log("⚠️ No tweet data in payload");
            return res.json({ 
                message: "No tweet data to process",
                status: "success"
            });
        }

        console.log(`🔄 Processing ${payload.data.length} tweets`);
        let processed = 0;
        let failed = 0;

        for (const tweet of payload.data) {
            try {
                console.log(`📱 Processing tweet ${tweet.id}`);

                // Structure the tweet data in a consistent format
                const tweetData = {
                    id: tweet.id,
                    text: tweet.text,
                    author: tweet.username || `user_${tweet.author_id}`,
                    url: `https://twitter.com/${tweet.username || `user_${tweet.author_id}`}/status/${tweet.id}`,
                    created_at: tweet.created_at,
                    metrics: tweet.public_metrics,
                };

                // Analyze sentiment
                console.log("🔍 Analyzing sentiment...");
                const sentimentData = await analyzeSentiment(tweet.text);
                console.log(`📊 Sentiment: ${sentimentData.sentiment} (${sentimentData.score})`);

                // Send to Google Chat
                console.log("📤 Sending to Google Chat...");
                const sent = await sendToGoogleChat(tweetData, sentimentData);
                
                if (sent) {
                    processed++;
                } else {
                    failed++;
                }

                // Small delay to avoid overwhelming Google Chat API
                await new Promise(resolve => setTimeout(resolve, 100));

            } catch (error) {
                console.error(`❌ Error processing tweet ${tweet.id}:`, error);
                failed++;
            }
        }

        console.log(`✅ Completed: ${processed} processed, ${failed} failed`);

        res.json({
            message: `Processed ${processed} tweets successfully`,
            processed: processed,
            failed: failed,
            total_received: payload.data.length,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error("💥 Error processing webhook:", error);
        res.status(500).json({ 
            error: "Internal server error",
            message: error.message 
        });
    }
});

// Health check endpoint - always useful for monitoring
app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        service: "Twitter Sentiment Analysis Webhook",
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Basic info endpoint
app.get("/", (req, res) => {
    res.json({
        service: "Twitter Sentiment Analysis Webhook",
        version: "1.0.0",
        endpoints: {
            "POST /webhook/twitter": "Main webhook endpoint",
            "GET /health": "Health check",
            "GET /": "Service info"
        }
    });
});
```

I added extra logging and error handling because when things go wrong with webhooks, you need to know exactly what happened.

## Setting Up Google Cloud (The Slightly Tricky Part) ☁️

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Create Project" (top navigation)
3. Give it a name like "twitter-sentiment-analysis"
4. Note down your project ID - you'll need it later

### Step 2: Enable the Natural Language API

1. In your Google Cloud project, go to the "APIs & Services" → "Library"
2. Search for "Cloud Natural Language API"
3. Click on it and press "Enable"
4. Wait for it to enable (takes about 30 seconds)

### Step 3: Set Up Authentication

You have two options here:

**Option A: API Key (easier for development)**
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "API Key"
3. Copy the key and add it to your environment variables

**Option B: Service Account (better for production)**
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "Service Account"
3. Fill in the details and create
4. Download the JSON key file
5. Set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to point to this file

I use API keys for development and service accounts for production.

## Setting Up Google Chat Webhook (Much Easier!) 📱

1. Open Google Chat (chat.google.com)
2. Go to the space where you want notifications
3. Click the space name at the top → "Manage webhooks"
4. Click "Add webhook"
5. Give it a name like "Tweet Sentiment Alerts"
6. Copy the webhook URL - it'll look like: `https://chat.googleapis.com/v1/spaces/XXXXX/messages?key=XXXXX&token=XXXXX`

**Important**: Treat this URL like a password! Anyone with this URL can send messages to your chat.

## Let's Test This Thing! 🧪

### Start Your Server

```bash
node index.js
```

You should see:
```
Sentiment analysis service running on port 3000
Webhook URL: http://localhost:3000/webhook/twitter
```

### Send a Test Request

Open another terminal and run this curl command (or use Postman if you prefer):

```bash
curl -X POST http://localhost:3000/webhook/twitter \
  -H "Content-Type: application/json" \
  -d '{
    "data": [{
      "id": "1234567890123456789",
      "text": "This new product is absolutely incredible! Best purchase I have made all year! 🎉✨",
      "author_id": "987654321",
      "username": "happy_customer_2025",
      "created_at": "2025-09-01T15:30:00Z",
      "public_metrics": {
        "like_count": 25,
        "retweet_count": 8,
        "reply_count": 3,
        "quote_count": 2
      }
    }]
  }'
```

If everything is set up correctly, you should see:
1. Log messages in your server console
2. A beautiful notification in your Google Chat space

### What You'll See in Google Chat

Your notification will look something like this:

```
🎉 Tweet Alert - POSITIVE

📝 Tweet: "This new product is absolutely incredible! Best purchase I have made all year! 🎉✨"
👤 Author: @happy_customer_2025
😊 Sentiment: POSITIVE (Score: 0.9)
📊 Confidence: 0.8
🔗 Link: https://twitter.com/happy_customer_2025/status/1234567890123456789
⏰ Posted: 9/1/2025, 3:30:00 PM

📈 Engagement:
❤️ Likes: 25
🔄 Retweets: 8
💬 Replies: 3
📰 Quotes: 2
```

## Environment Configuration 🔧

Create a `.env` file in your project root:

```env
# Google Chat Configuration
GOOGLE_CHAT_WEBHOOK_URL=https://chat.googleapis.com/v1/spaces/YOUR_SPACE/messages?key=YOUR_KEY&token=YOUR_TOKEN

# Google Cloud Configuration
GOOGLE_CLOUD_PROJECT_ID=your-project-id-here
GOOGLE_APPLICATION_CREDENTIALS=./path/to/service-account-key.json

# Server Configuration
PORT=3000
NODE_ENV=development
```

Don't forget to install the `dotenv` package if you want to use this file:

```bash
npm install dotenv
```

Then add this to the top of your `index.js`:

```javascript
require('dotenv').config();
```

## Connecting to Your Existing Tweet Scheduler 🔗

Your existing tweet scheduler can now send data to this webhook. Here's how the integration would look:

```javascript
// In your existing scheduler code
const webhookEndpoint = 'http://localhost:3000/webhook/twitter';

async function sendTweetsToWebhook(foundTweets) {
    const payload = {
        data: foundTweets,
        meta: {
            result_count: foundTweets.length,
            timestamp: new Date().toISOString(),
            source: 'tweet-scheduler-v1'
        }
    };

    try {
        const response = await axios.post(webhookEndpoint, payload);
        console.log(`Sent ${foundTweets.length} tweets for sentiment analysis`);
        return response.data;
    } catch (error) {
        console.error('Failed to send tweets to webhook:', error);
        // You might want to implement retry logic here
    }
}
```

## Production Considerations 🚀

### 1. Security First

Add authentication to your webhook:

```javascript
app.use('/webhook', (req, res, next) => {
    const authHeader = req.headers.authorization;
    const expectedToken = process.env.WEBHOOK_SECRET;
    
    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
});
```

### 2. Rate Limiting

Install and configure rate limiting:

```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/webhook', limiter);
```

### 3. Better Error Handling

I like to use a centralized error handler:

```javascript
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        error: 'Something went wrong',
        timestamp: new Date().toISOString()
    });
});
```

### 4. Monitoring and Logging

For production, consider adding:
- Structured logging with Winston
- Application monitoring with tools like New Relic or DataDog
- Health check endpoints
- Metrics collection

## Deploying to Production 🌐

### Option 1: Heroku (Easiest)

1. Create a `Procfile`:
```
web: node index.js
```

2. Deploy:
```bash
git init
git add .
git commit -m "Initial commit"
heroku create your-app-name
heroku config:set GOOGLE_CHAT_WEBHOOK_URL="your-url"
heroku config:set GOOGLE_CLOUD_PROJECT_ID="your-project-id"
git push heroku main
```

### Option 2: Railway (Also Easy)

1. Connect your GitHub repository
2. Set environment variables in the dashboard
3. Deploy automatically

### Option 3: Google Cloud Run (More Control)

1. Create a `Dockerfile`
2. Build and push to Google Container Registry
3. Deploy to Cloud Run

## What I Learned Building This 📚

1. **Start simple**: My first version just forwarded tweets to Google Chat. Adding sentiment analysis came later.

2. **Error handling is crucial**: Webhooks fail in interesting ways. Always assume something will go wrong.

3. **Logging saves time**: When debugging webhook issues at 2 AM, good logs are your best friend.

4. **Environment variables are essential**: Never hardcode secrets, even in development.

5. **Testing is tricky**: Webhooks are harder to test than regular APIs. Build good test endpoints.

## Extending This Further 🚀

Here are some ideas I'm considering for v2:

### Advanced Features
- **Multiple sentiment models**: Compare Google Cloud with AWS Comprehend
- **Trend analysis**: Track sentiment changes over time
- **Auto-responses**: Automatically reply to very negative tweets
- **Slack/Discord support**: Send notifications to multiple platforms

### Data & Analytics
- **Database storage**: Keep a history of all analyzed tweets
- **Dashboard**: Web interface to view trends and statistics
- **Reporting**: Daily/weekly sentiment summaries
- **Keyword analysis**: Which words correlate with positive/negative sentiment?

### Smart Filtering
- **Priority scoring**: Combine sentiment + engagement metrics + follower count
- **Duplicate detection**: Don't send notifications for retweets of the same content
- **Time-based filtering**: Only notify during business hours

## Final Thoughts 💭

Building this webhook taught me that the best solutions are often simple ones. Instead of trying to build a complex AI system from scratch, I leveraged existing tools (Google Cloud AI) and focused on the integration and user experience.

The result is a system that:
- ✅ Works reliably with my existing tweet scheduler
- ✅ Gives me actionable insights, not just raw data
- ✅ Saves me hours of manual tweet reading every week
- ✅ Helps me respond quickly to both praise and criticism

The total development time was about 6 hours spread over a weekend, and most of that was spent on Google Cloud setup and testing.

## Complete File Structure 📁

Here's what your final project should look like:

```
twitter-sentiment-webhook/
├── index.js              # Main application
├── package.json          # Dependencies and scripts
├── package-lock.json     # Locked dependency versions
├── .env                  # Environment variables (don't commit!)
├── .env.example          # Template for environment variables
├── .gitignore            # Git ignore file
├── Procfile              # For Heroku deployment
├── Dockerfile            # For containerized deployment
└── README.md             # Project documentation
```

## Need Help? 🤝

If you run into issues building this, here are the most common problems I've seen:

**"Sentiment analysis failed"**
- Check your Google Cloud project ID and credentials
- Make sure the Natural Language API is enabled
- Verify your API quotas aren't exceeded

**"Failed to send Google Chat notification"**
- Double-check your webhook URL
- Make sure the Google Chat space exists and the webhook is active
- Test the webhook URL directly with curl

**"No tweet data to process"**
- Check that your scheduler is sending data in the expected format
- Verify the webhook endpoint URL
- Look at the server logs to see what data is being received

I spent way too much time debugging these exact issues, so you don't have to! 😅

---

*That's a wrap! I hope this helps you build your own smart Twitter monitoring system. If you build something cool with this, I'd love to hear about it. And if you have ideas for improvements, let me know - I'm always looking for ways to make this better.*

*Happy coding! 🚀*