// background.js

// --- CONFIGURATION ---
const API_KEY_PREFIX = "AIzaSyBHrTa-us-7Pv91DwOZPd2W_nFHs00"; 
// ---------------------

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "capture") {
    handleCaptureRequest(sender.tab.id);
    return true; 
  }
  
  if (request.action === "saveKeySuffix") {
    chrome.storage.local.set({ keySuffix: request.suffix }, () => {
      handleCaptureRequest(sender.tab.id);
    });
  }
});

function handleCaptureRequest(tabId) {
  chrome.storage.local.get(['keySuffix'], (result) => {
    if (!result.keySuffix) {
      chrome.tabs.sendMessage(tabId, { action: "need_auth" });
      return;
    }

    const fullApiKey = API_KEY_PREFIX + result.keySuffix;

    chrome.tabs.captureVisibleTab(null, { format: "jpeg" }, async (dataUrl) => {
      if (chrome.runtime.lastError) {
        sendError(tabId, chrome.runtime.lastError.message);
        return;
      }

      try {
        const base64Image = dataUrl.split(",")[1];
        // Switched to gemini-2.5-pro as 1.5 is deprecated
        const answer = await callGeminiAPI(base64Image, fullApiKey);
        chrome.tabs.sendMessage(tabId, { action: "result", answer: answer });
      } catch (error) {
        sendError(tabId, error.message);
      }
    });
  });
}

function sendError(tabId, message) {
  chrome.tabs.sendMessage(tabId, { action: "error", message: message });
}

async function callGeminiAPI(base64Image, apiKey) {
  // UPDATED MODEL: gemini-2.5-pro
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${apiKey}`;

 const payload = {
    contents: [
      {
        parts: [
          { 
            // UPDATED PROMPT: Ask for ALL questions in a list format
            text: "Analyze this image. Identify EVERY question visible (multiple choice, fill-in-the-blank, etc.). \n\nOutput a numbered list of answers. \nFormat:\n1. [Short distinct part of question]: [CORRECT ANSWER/OPTION]\n2. [Short distinct part of question]: [CORRECT ANSWER/OPTION]\n\nDo not include explanations. Just the list." 
          },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: base64Image
            }
          }
        ]
      }
    ]
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json();
    // Improved error handling to see exactly what Google says
    throw new Error(errorData.error.message || `API Error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text.trim();
}