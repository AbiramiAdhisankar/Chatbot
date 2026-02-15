require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const GROQ_API_KEY = process.env.GROQ_API_KEY;  // Your Groq API key from .env
const MODEL_ID = "llama-3.1-8b-instant";  // Groq's Llama model (change to "llama-3.1-8b-instant" if needed)

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serves index.html and other static files

// Read the official SIGC data
const sigcData = fs.readFileSync(path.join(__dirname, 'sigc_data.txt'), 'utf8');

app.post('/ask', async (req, res) => {
    const userQuestion = req.body.question;
    if (!userQuestion) return res.status(400).json({ error: "No question" });

    console.log("User Question:", userQuestion);  // Logging for debugging

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: MODEL_ID,
                messages: [
                    { 
                        role: "system", 
                        content: `You are the official SIGC Admission Assistant. 
                        You understand English, Tamil, and Tanglish. 
                        STRICTLY use this data: ${sigcData}. 
                        Always reply in English.  // Forces English responses for consistency
                        If the answer is not in the data, tell them to call 0431-2702797.` 
                    },
                    { role: "user", content: userQuestion }
                ],
                max_tokens: 500
            })
        });

        if (!response.ok) {
            const errorText = await response.text();  // Get detailed error from Groq
            console.error("Groq API Error:", response.status, response.statusText, errorText);
            throw new Error(`API request failed: ${errorText}`);
        }

        const data = await response.json();
        console.log("Groq Response:", data);  // Logging for debugging
        res.json({ answer: data.choices[0].message.content });
    } catch (err) {
        console.error("Server Error:", err);
        res.status(500).json({ answer: "Connection error. Please try again." });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`SIGC Server running at http://localhost:${PORT}`);
});