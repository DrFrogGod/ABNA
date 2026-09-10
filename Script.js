$(function () {

    // ---------- GET LOG CONTENT ----------
    function getLogContent(id) {
        const logElement = document.getElementById(id);
        if (logElement) return logElement.textContent.trim();
        return null;
    }

    // ---------- GLOBAL DATA ----------
    let currentPath = ["home"];

    function updatePrompt() {
        term.set_prompt(currentPath.join(" > ") + " > ");
    }
    
    let currentUser = null; // set after login

    const USERS = {
        "CB-T1ST": { password: "L3tMEL3@ve", role: "LEVEL_2", title: "Sonar Technician" },
        "AH-T1MB": { password: "Password2", role: "LEVEL_2", title: "Marine Biologist" },
        "SC-T1EV": { password: "Password2", role: "LEVEL_1", title: "Exotic Veterinarian" },
        "SR-CREW": { password: "VOID", role: "SKELETON", title: "Maintenance Crew" },
        "PS-ABNA": { password: "ROOT", role: "ADMIN", title: "Ribbon Maria OverSeer" },
        //testing
        "1" : { password: "1", role: "ADMIN", title: "BadBitch"}
    };

    const ROLE_LEVELS = {
        "LEVEL_1": 1,
        "LEVEL_2": 2,
        "LEVEL_3": 3,
        "LEVEL_4": 4,
        "SKELETON": 5,
        "ADMIN": 999
    };

    const LOG_SECURITY = {
        "log1": "LEVEL_1",
        "log2": "LEVEL_3",
        "log3": "LEVEL_4",
        "blackfile": "SKELETON"
    };

    const LOG_DISPLAY = {
        "log1": "Meeting with upper management",
        "log2": "Daily system maintenance",
        "log3": "Field operations report",
        "blackfile": "Classified Skeleton File"
    };

    const LOG_METADATA = {
        "log1": { startedBy: "1", recipients: ["Alice", "Bob"], type: "READ ONLY", category: "personalChats" },
        "log2": { startedBy: "1", recipients: ["Kai", "JB-T3C"], type: "RESPONSE LOG", category: "groupChats" },
        "log3": { startedBy: "1", recipients: ["SC-T1EV", "Kai"], type: "READ ONLY", category: "groupChats" },
        "blackfile": { startedBy: "1", recipients: ["PS-ABNA"], type: "SECRET", category: "personalChats" }
    };

    const TERMINAL_KEYS = {
    "123456": { requiredLevel: "LEVEL_3", message: "Level 3 Archive Unlocked" },
    "999999": { requiredLevel: "ADMIN", message: "Root Console Access Granted" }
    };

    // ---------- NEW DYNAMIC STORAGE ----------
let LOGS = {
    personalChats: [],
    groupChats: [],
    personalNotes: [],
    groupNotes: [],
    mail: []
};

function saveLogs() {
    localStorage.setItem("ABMA_LOGS", JSON.stringify(LOGS));
}

function loadLogs() {
    const saved = localStorage.getItem("ABMA_LOGS");
    if (saved) LOGS = JSON.parse(saved);
}

    // ---------- TERMINAL ----------
    const term = $('#terminal').terminal(handleCommand, {
        greetings: '',
        prompt: '',
        enabled: false
    });

    bootSequence(term);
   

    // ---------- BOOT SEQUENCE ----------
    function bootSequence(term) {
        const bootLines = [
            "ABMA Secure Terminal v3.4.18",
            "Initializing system kernel...",
            "[loading]",
            "Loading security modules...",
            "[loading]",
            "Establishing encrypted uplink...",
            "[loading]",
            "Connection secured.",
            "Authenticating user..."
        ];

        let i = 0;

        function nextLine() {
            if (i >= bootLines.length) {
                authenticateUser();
                return;
            }

            const line = bootLines[i];

            if (line === "[loading]") {
                let dots = 0;
                term.echo("[loading]");
                const loadingInterval = setInterval(() => {
                    const dotString = ".".repeat(dots % 4);
                    term.update(-1, "[loading] " + dotString);
                    dots++;
                }, 500);

                setTimeout(() => {
                    clearInterval(loadingInterval);
                    i++;
                    nextLine();
                }, 3000);
            } else {
                term.echo(line);
                i++;
                setTimeout(nextLine, 500);
            }
        }

        nextLine();
    }

    // ---------- LOGIN ----------
    function authenticateUser() {
        term.push(function(username) {

            if (!USERS[username]) {
                term.echo("User not found.");
                term.pop();
                authenticateUser();
                return;
            }

            const userData = USERS[username];

            term.push(function(password) {

                if (password === userData.password) {

                    currentUser = {
                        username: username,
                        role: userData.role,
                        title: userData.title
                    };

                    term.echo("");
                    term.echo("Access Granted.");
                    term.echo("Security Clearance: " + currentUser.role);
                    term.echo("Position: " + currentUser.title);
                    term.echo("");

                    term.pop();
                    term.pop();

                    loadLogs();
                    currentPath = ["home"];
                    updatePrompt();
                    term.enable();

                } else {
                    term.echo("Invalid password.");
                    term.pop();
                    authenticateUser();
                }

            }, { prompt: "Password: ", echo: false });

        }, { prompt: "Username: " });
    }

    // ---------- PERMISSION CHECK ----------
    function hasAccess(requiredRole) {
        if (!currentUser) return false;
        const userLevel = ROLE_LEVELS[currentUser.role];
        const requiredLevel = ROLE_LEVELS[requiredRole];
        if (currentUser.role === "ADMIN") return true;
        return userLevel >= requiredLevel;
    }

    function canAccessLog(fileId) {
        const meta = LOG_METADATA[fileId];
        if (!meta) return false;

        const requiredRole = LOG_SECURITY[fileId];
        if (!hasAccess(requiredRole)) return false;

        if (meta.category === "personal") {
            return meta.recipients.includes(currentUser.username) || meta.startedBy === currentUser.username;
        } else if (meta.category === "open") {
            return meta.recipients.includes(currentUser.username);
        } else if (meta.category === "email") {
            return meta.recipients.includes(currentUser.username) || meta.startedBy === currentUser.username;
        }

        return false;
    }

    // ---------- COMMAND HANDLER ----------
    function handleCommand(command, term) {
        command = command.trim().toLowerCase();

        if (command === "home") {
            currentPath = ["home"];
            showHome();
            updatePrompt();
            return;
        }

        if (command === "back") {
            if (currentPath.length > 1) {
                currentPath.pop();
                navigateCommand("");
                updatePrompt();
            }
            return;
        }

        if (command === "terminal_key_input") {
            terminalKeyInput();
            return;
        }

        if (command === "help") {
            term.echo("Commands:");
            term.echo("list_log");
            term.echo("open [log]");
            return;
        }

        if (command === "list_log") {
            term.echo("Available logs:");
            for (let file in LOG_SECURITY) {
                if (canAccessLog(file)) {
                    term.echo("- " + file + " : " + LOG_DISPLAY[file]);
                }
            }
            return;
        }

        /*else if (command.startsWith("open ")) {
            const file = command.split(" ")[1];
            if (!LOG_SECURITY[file]) { term.echo("File does not exist."); return; }
            if (!canAccessLog(file)) { term.echo("ACCESS DENIED."); return; }

            const content = getLogContent(file);
            if (content) openLog(file, content);
            else term.echo("File not found.");
        } 
        else {
            term.echo("Unknown command.");
        }
    }*/

        navigateCommand(command);
    }

    // ---------- OPEN LOG ----------
    function showHome() {
    term.clear();
    term.echo("Home:");
    term.echo("- user info");
    term.echo("- chat logs");
    term.echo("- notes");
    term.echo("- mail");
    term.echo("- terminal_key_input");
}

function navigateCommand(command) {

    if (currentPath.join(">") === "home") {

        if (command === "chat logs") {
            currentPath.push("chat logs");
            showChatCategories();
        }
        else if (command === "notes") {
            currentPath.push("notes");
            showNoteCategories();
        }
        else if (command === "user info") {
            term.echo("User: " + currentUser.username);
            term.echo("Role: " + currentUser.role);
            term.echo("Title: " + currentUser.title);
        }
    }

    else if (currentPath.join(">") === "home>chat logs") {

        if (command === "personal chats") {
            currentPath.push("personal chats");
            listPersonalChats();
        }
        else if (command === "group chats") {
            currentPath.push("group chats");
            term.echo("Group chats coming soon.");
        }
    }

    else if (currentPath.join(">") === "home>notes") {

        if (command === "personal notes") {
            currentPath.push("personal notes");
            listPersonalNotes();
        }
        else if (command === "group notes") {
            currentPath.push("group notes");
            term.echo("Group notes coming soon.");
        }
    }

    else if (currentPath.join(">") === "home>chat logs>personal chats") {

    if (command === "create new chat log") {
        createNewChatFlow();
        return;
    }

    const chat = LOGS.personalChats.find(c => c.name.toLowerCase() === command);
    if (chat) {
        openChat(chat);
        return;
    }
    }

    else if (currentPath.join(">") === "home>notes>personal notes") {

    if (command === "create new notes log") {
        createNewNoteFlow();
        return;
    }

    const note = LOGS.personalNotes.find(n => n.name.toLowerCase() === command);
    if (note) {
        openNote(note);
        return;
    }
    }

    else {
        term.echo("Unknown command.");
    }

    updatePrompt();
}

function showChatCategories() {
    term.clear();
    term.echo(`- personal chats [${LOGS.personalChats.length}]`);
    term.echo(`- group chats [${LOGS.groupChats.length}]`);
}

function showNoteCategories() {
    term.clear();
    term.echo(`- personal notes [${LOGS.personalNotes.length}]`);
    term.echo(`- group notes [${LOGS.groupNotes.length}]`);
}

function listPersonalChats() {
    term.clear();
    term.echo("- create new chat log");

    LOGS.personalChats.forEach((chat, index) => {
        term.echo(`- ${chat.name}`);
    });
}

    // ---------- TYPEWRITER ----------
    function typeLog(text, term, speed = 30, callback) {
        let i = 0;
        const interval = setInterval(() => {
            if (i < text.length) term.insert(text[i++]);
            else { clearInterval(interval); term.echo(''); if (callback) callback(); }
        }, speed);
    }

    // ---------- MENU UPDATE ----------
    function updateMenu(logId) {
        const menuDiv = document.querySelector(".menu");
        if (!logId || !LOG_METADATA[logId]) { menuDiv.innerHTML = ""; return; }

        const meta = LOG_METADATA[logId];
        menuDiv.innerHTML = `
            <strong>LOG NAME:</strong> ${LOG_DISPLAY[logId]}<br>
            <strong>LOG STARTED BY:</strong> ${meta.startedBy}<br>
            <strong>RECIPIENTS:</strong> ${meta.recipients.join(", ")}<br>
            <strong>LOG TYPE:</strong> ${meta.type}<br>
            <strong>CATEGORY:</strong> ${meta.category.toUpperCase()}<br>
        `;
    }

    // ---------- LIST LOGS BY CATEGORY ----------
    function listLogsByCategory(category) {
        term.echo(`Available ${category} logs:`);
        for (let file in LOG_SECURITY) {
            const meta = LOG_METADATA[file];
            if (meta.category === category && canAccessLog(file)) {
                term.echo("- " + file + " : " + LOG_DISPLAY[file]);
            }
        }
    }
    
    //-------------- CHAT FLOW? --------------

    function createNewChatFlow() {

    term.push(function(username) {

        if (!USERS[username]) {
            term.echo("UserName not found");
            term.pop();
            return;
        }

        term.push(function(chatName) {

            const newChat = {
                id: "chat_" + Date.now(),
                name: chatName,
                participants: [currentUser.username, username],
                messages: []
            };

            LOGS.personalChats.unshift(newChat);
            saveLogs();

            term.pop();
            term.pop();
            openChat(newChat);

        }, { prompt: "Chat Name: " });

    }, { prompt: "Enter Username (AA-T1AA): " });
}

function openChat(chat) {

    term.clear();

    chat.messages.forEach(msg => {
        term.echo(`[ User$$${msg.sender} -]#`);
        term.echo(msg.text + "\n");
    });

    term.push(function(message) {

        chat.messages.push({
            sender: currentUser.username,
            text: message,
            timestamp: Date.now()
        });

        saveLogs();

        term.echo(`[ User$$${currentUser.username} -]#`);
        term.echo(message + "\n");

    }, {
        prompt: `[ User$$${currentUser.username} -]# `
    });
}

    function listPersonalNotes() {
    term.clear();
    term.echo("- create new notes log");

    LOGS.personalNotes.forEach(note => {
        term.echo(`- ${note.name}`);
    });
}

function createNewNoteFlow() {

    term.push(function(noteName) {

        const newNote = {
            id: "note_" + Date.now(),
            name: noteName,
            content: ""
        };

        LOGS.personalNotes.unshift(newNote);
        saveLogs();

        term.pop();
        openNote(newNote);

    }, { prompt: "Note Name: " });
}

function openNote(note) {

    term.clear();
    term.echo(note.content);

    term.push(function(text) {

        note.content += "\n" + text;
        saveLogs();

    }, {
        prompt: `${note.name} > `
    });
}

function terminalKeyInput() {

    term.push(function(code) {

        if (!TERMINAL_KEYS[code]) {
            term.echo("[INVALID KEY]");
            term.pop();
            return;
        }

        const key = TERMINAL_KEYS[code];

        if (!hasAccess(key.requiredLevel)) {
            term.echo("[ACCESS DENIED]");
            term.pop();
            currentPath = ["home"];
            updatePrompt();
            return;
        }

        term.echo(key.message);
        term.pop();

    }, { prompt: "Enter 6-digit Terminal Key: " });
}

});