// ============================================
// SAMPLE CODES
// ============================================
const sampleCodes = {
    python_division: `def calculate_average(numbers):
    total = sum(numbers)
    return total / len(numbers)

data = []
result = calculate_average(data)
print(f"Average: {result}")`,

    js_syntax: `function greet(name) {
    if (name = "Alice") {
        console.log("Hello " + name)
    }
}
greet("Alice")`,

    python_indent: `def check_number(n):
if n > 0:
print("Positive")
else:
print("Negative")

check_number(5)`,

    js_null: `let user = null;
console.log(user.name);
console.log("This won't execute");`,

    js_loop: `let sum = 0;
for (let i = 0; i <= 10; i++) {
    sum += i;
}
console.log("Sum:", sum);`,

    python_list: `numbers = [1, 2, 3, 4, 5]
for num in numbers:
    print(num * 2)`
};

// ============================================
// DOM ELEMENTS
// ============================================
const codeEditor = document.getElementById('codeEditor');
const lineNumbers = document.getElementById('lineNumbers');
const languageSelect = document.getElementById('languageSelect');
const analyzeBtn = document.getElementById('analyzeBtn');
const runBtn = document.getElementById('runBtn');
const fixBtn = document.getElementById('fixBtn');
const clearBtn = document.getElementById('clearBtn');
const consoleOutput = document.getElementById('consoleOutput');
const clearOutput = document.getElementById('clearOutput');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const themeToggle = document.getElementById('themeToggle');

// ============================================
// THEME TOGGLE
// ============================================
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    themeToggle.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
});

// ============================================
// LINE NUMBERS
// ============================================
function updateLineNumbers() {
    const lines = codeEditor.value.split('\n').length;
    lineNumbers.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
}
codeEditor.addEventListener('input', updateLineNumbers);
codeEditor.addEventListener('scroll', () => {
    lineNumbers.scrollTop = codeEditor.scrollTop;
});

// ============================================
// LOAD SAMPLE CODE
// ============================================
document.querySelectorAll('.btn-example').forEach(btn => {
    btn.addEventListener('click', () => {
        const example = btn.dataset.example;
        codeEditor.value = sampleCodes[example];
        updateLineNumbers();
        addAIMessage(`📘 Loaded a <b>${btn.textContent}</b> example. Click "Run Code" to execute it, and I’ll explain any issues!`);
    });
});

// ============================================
// CLEAR EDITOR & OUTPUT
// ============================================
clearBtn.addEventListener('click', () => {
    codeEditor.value = '';
    updateLineNumbers();
    consoleOutput.innerHTML = '';
    addAIMessage('🧹 Editor cleared. Ready for new code!');
});
clearOutput.addEventListener('click', () => consoleOutput.innerHTML = '');

// ============================================
// CHAT MESSAGE HELPERS
// ============================================
function addAIMessage(text) {
    const div = document.createElement('div');
    div.className = 'message ai-message';

    const html = marked.parse(text);
    div.innerHTML = `
        <div class="ai-header">🤖 <strong>CodeFixer AI</strong></div>
        <div class="ai-body">${html}</div>
        <div class="message-time">${new Date().toLocaleTimeString()}</div>
    `;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Highlight code blocks
    div.querySelectorAll('pre code').forEach(block => hljs.highlightElement(block));
}

function addUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'message user-message';
    div.innerHTML = `
        <div class="user-bubble">${text}</div>
        <div class="message-time">${new Date().toLocaleTimeString()}</div>
    `;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'typing-indicator';
    div.id = 'typingIndicator';
    div.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}
function removeTypingIndicator() {
    const typing = document.getElementById('typingIndicator');
    if (typing) typing.remove();
}

// ============================================
// OUTPUT DISPLAY HELPERS
// ============================================
function displayOutput(outputs) {
    consoleOutput.innerHTML = '';
    outputs.forEach(output => {
        const div = document.createElement('div');
        div.className = output.type === 'error' ? 'output-error' : 'output-success';
        div.textContent = output.content;
        consoleOutput.appendChild(div);
    });
}

function displayError(error) {
    consoleOutput.innerHTML = `
        <div class="output-error">❌ ${error.type}: ${error.message}</div>
        ${error.line ? `<div class="output-error">Line ${error.line}: ${error.snippet}</div>` : ''}
    `;
}

// ============================================
// RUN CODE USING BACKEND (Judge0)
// ============================================
runBtn.addEventListener('click', async () => {
    const code = codeEditor.value.trim();
    const language = languageSelect.value;
    if (!code) return addAIMessage('⚠️ Please enter some code first!');

    consoleOutput.innerHTML = '<div class="output-warning">⏳ Running code...</div>';
    showTypingIndicator();

    try {
        const res = await fetch("http://localhost:5000/run", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, language }),
        });
        const data = await res.json();
        removeTypingIndicator();

        if (data.error) {
            displayError({ message: data.error, type: "RuntimeError", line: 0, snippet: "" });
            await getAIAnalysisFromServer(language, code, data.error);
        } else {
            displayOutput([{ type: "log", content: data.output }]);
            addAIMessage(`✅ <strong>Code executed successfully!</strong><br>Output shown below.`);
        }
    } catch (err) {
        removeTypingIndicator();
        displayError({ message: err.message, type: "NetworkError", line: 0, snippet: "" });
    }
});

// ============================================
// REAL GROQ AI ANALYSIS
// ============================================
async function getAIAnalysisFromServer(language, code, error) {
    try {
        showTypingIndicator();
        const res = await fetch("http://localhost:5000/ai-analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ language, code, error }),
        });
        removeTypingIndicator();
        const data = await res.json();

        if (data.response) {
            addAIMessage(`**Groq AI Analysis:**\n\n${data.response}`);
        } else if (data.error) {
            addAIMessage(`❌ AI Error: ${data.error}`);
        } else {
            addAIMessage("⚠️ No response received from AI.");
        }
    } catch (err) {
        removeTypingIndicator();
        addAIMessage(`❌ Network Error while contacting AI: ${err.message}`);
    }
}

// ============================================
// ANALYZE BUTTON (Send to Groq AI)
// ============================================
analyzeBtn.addEventListener('click', async () => {
    const code = codeEditor.value.trim();
    const language = languageSelect.value;
    if (!code) return addAIMessage('⚠️ Please enter some code first!');

    addAIMessage("🔍 Sending your code to Groq AI for deep analysis...");
    await getAIAnalysisFromServer(language, code, "");
});

// ============================================
// AUTO-FIX FEATURE
// ============================================
fixBtn.addEventListener('click', () => {
    const code = codeEditor.value.trim();
    if (!code) return addAIMessage('⚠️ Please enter some code first!');

    showTypingIndicator();
    setTimeout(() => {
        removeTypingIndicator();
        const language = languageSelect.value;
        const { fixedCode, fixes } = autoFixCode(code, language);
        if (fixes.length > 0) {
            codeEditor.value = fixedCode;
            updateLineNumbers();
            addAIMessage(`🔧 Auto-Fix Applied:\n${fixes.join('\n')}\n✅ Corrected code is now in the editor.`);
        } else {
            addAIMessage('ℹ️ No automatic fixes could be applied.');
        }
    }, 1000);
});

function autoFixCode(code, language) {
    let fixedCode = code;
    const fixes = [];
    if (language === 'python') {
        const lines = fixedCode.split('\n');
        lines.forEach((line, i) => {
            if (/^\s*(if|elif|else|for|while|def|class)\b/.test(line.trim()) && !line.trim().endsWith(':')) {
                lines[i] = line + ':';
                fixes.push(`Added colon on line ${i + 1}`);
            }
        });
        fixedCode = lines.join('\n');
    } else if (language === 'javascript') {
        const newCode = fixedCode.replace(/if\s*\(([^)]*[^=])=([^=][^)]*)\)/g, 'if ($1==$2)');
        if (newCode !== fixedCode) fixes.push('Changed assignment (=) to comparison (==) in condition');
        fixedCode = newCode;
    }
    return { fixedCode, fixes };
}

// ============================================
// CHAT FUNCTIONALITY
// ============================================
sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', e => { if (e.key === 'Enter') sendMessage(); });

function sendMessage() {
    const message = chatInput.value.trim();
    if (!message) return;
    addUserMessage(message);
    chatInput.value = '';
    showTypingIndicator();
    setTimeout(() => {
        removeTypingIndicator();
        respondToMessage(message);
    }, 700);
}

function respondToMessage(message) {
    const lower = message.toLowerCase();
    if (lower.includes('help')) addAIMessage('🧠 I can help you run code, debug errors, and explain issues using Groq AI.');
    else if (lower.includes('bug')) addAIMessage('🐞 Run your code, and I’ll explain any bugs found!');
    else if (lower.includes('analyze')) addAIMessage('🔍 Click the "Analyze" button to get AI-powered insights.');
    else addAIMessage(`💬 You said: "${message}". Try running or analyzing your code!`);
}

// ============================================
// INIT
// ============================================
updateLineNumbers();
addAIMessage("👋 Hello! I’m **CodeFixer AI**. Paste your code and click ▶️ <em>Run Code</em> or 🔍 <em>Analyze</em> to get smart debugging help!");
console.log('🤖 CodeFixer connected to Groq AI backend!');