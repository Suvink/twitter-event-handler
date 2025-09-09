const express = require("express");
const axios = require("axios");
require("dotenv").config();
const { LanguageServiceClient } = require("@google-cloud/language");

const app = express();
const port = process.env.PORT || 3000;

const CONFIG = {
    googleChatWebhookUrl:
        process.env.GOOGLE_CHAT_WEBHOOK_URL ||
        "https://chat.googleapis.com/v1/spaces/AAQA15W-cwM/messages?key=AIzaSyDdI0hCZtE6vySjMm-WEfRq3CPzqKqqsHI&token=YUFoelI1Aq0uPrwL9cT0yuIRnDvGVaMiZZl-F2qZ6Ak",
};

// Initialize Google Cloud Language client
const languageClient = new LanguageServiceClient({
    projectId: CONFIG.googleCloudProjectId,
    apiKey: process.env.API_KEY,
});

app.use(express.json());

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

        let sentimentLabel = "NEUTRAL";
        if (score > 0.25) sentimentLabel = "POSITIVE";
        else if (score < -0.25) sentimentLabel = "NEGATIVE";

        return {
            sentiment: sentimentLabel,
            score: Math.round(score * 100) / 100,
            confidence: Math.round((sentiment.magnitude || 0) * 100) / 100,
        };
    } catch (error) {
        console.error("Sentiment analysis failed:", error);
        return { sentiment: "NEUTRAL", score: 0, confidence: 0 };
    }
}

// Send notification to Google Chat
async function sendToGoogleChat(tweetData, sentimentData) {
    const emoji = sentimentData.sentiment === "POSITIVE" ? "😊" : sentimentData.sentiment === "NEGATIVE" ? "😞" : "😐";

    const message = {
        text: `🐦 *New Tweet Alert!*

📝 *Tweet:* "${tweetData.text}"
👤 *Author:* @${tweetData.author}
${emoji} *Sentiment:* ${sentimentData.sentiment} (Score: ${sentimentData.score})
📊 *Confidence:* ${sentimentData.confidence}
🔗 *Link:* ${tweetData.url}

📈 *Metrics:*
❤️ Likes: ${tweetData.metrics?.like_count || 0}
🔄 Retweets: ${tweetData.metrics?.retweet_count || 0}
💬 Replies: ${tweetData.metrics?.reply_count || 0}
📰 Quotes: ${tweetData.metrics?.quote_count || 0}`,
    };

    try {
        await axios.post(CONFIG.googleChatWebhookUrl, message);
        console.log("Notification sent to Google Chat");
        return true;
    } catch (error) {
        console.error("Failed to send Google Chat notification:", error.message);
        return false;
    }
}

// Main webhook endpoint - receives tweet data from external service
app.post("/webhook/twitter", async (req, res) => {
    console.log("Received webhook event");

    try {
        const payload = req.body;

        // Check if we have tweet data
        if (!payload.data || payload.data.length === 0) {
            return res.json({ message: "No tweet data to process" });
        }

        let processed = 0;

        for (const tweet of payload.data) {
            console.log(`Processing tweet: ${tweet.id}`);

            const tweetData = {
                id: tweet.id,
                text: tweet.text,
                author: `user_${tweet.author_id}`,
                url: `https://twitter.com/user_${tweet.author_id}/status/${tweet.id}`,
                created_at: tweet.created_at,
                metrics: tweet.public_metrics,
            };

            // Analyze sentiment
            console.log("Analyzing sentiment...");
            const sentimentData = await analyzeSentiment(tweet.text);

            // Send to Google Chat
            console.log("Sending to Google Chat...");
            await sendToGoogleChat(tweetData, sentimentData);

            processed++;
        }

        res.json({
            message: `Processed ${processed} tweets`,
            processed: processed,
            total_received: payload.meta?.result_count || payload.data.length,
        });
    } catch (error) {
        console.error("Error processing webhook:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Start server
app.listen(port, () => {
    console.log(`Sentiment analysis service running on port ${port}`);
    console.log(`Webhook URL: http://localhost:${port}/webhook/twitter`);
});
