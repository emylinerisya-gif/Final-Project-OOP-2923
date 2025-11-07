const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const itineraryFilePath = path.join(__dirname, 'data', 'itinerary.json');

function ensureDataDirectory() {
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
}

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webSecurity: false,
        },
    });

    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    // mainWindow.webContents.openDevTools(); // optional for debugging
}

// --- Helper functions ---
function readItineraries() {
    try {
        ensureDataDirectory();
        if (!fs.existsSync(itineraryFilePath)) return [];
        const rawData = fs.readFileSync(itineraryFilePath, 'utf8');
        return JSON.parse(rawData || '[]');
    } catch (err) {
        console.error('Error reading itineraries:', err);
        return [];
    }
}

function writeItineraries(itineraries) {
    try {
        ensureDataDirectory();
        fs.writeFileSync(itineraryFilePath, JSON.stringify(itineraries, null, 2));
    } catch (err) {
        console.error('Error writing itineraries:', err);
    }
}

// --- IPC handlers ---
ipcMain.on('add-itinerary', (event, newItinerary) => {
    const itineraries = readItineraries();
    itineraries.push({ ...newItinerary, id: Date.now() });
    writeItineraries(itineraries);
    event.reply('itinerary-added', newItinerary);
});

ipcMain.on('get-itineraries', (event) => {
    const itineraries = readItineraries();
    event.reply('itineraries-data', itineraries);
});

ipcMain.on('delete-itinerary', (event, index) => {
    const itineraries = readItineraries();
    if (index >= 0 && index < itineraries.length) {
        itineraries.splice(index, 1);
        writeItineraries(itineraries);
        event.reply('itinerary-deleted', true);
    }
});

ipcMain.on('update-itinerary', (event, updatedItinerary) => {
    const itineraries = readItineraries();
    const { index, ...data } = updatedItinerary;

    if (itineraries[index]) {
        itineraries[index] = {
            ...itineraries[index],
            ...data,
            updatedAt: new Date().toISOString()
        };
        writeItineraries(itineraries);
        event.reply('itinerary-updated', true);
    } else {
        event.reply('itinerary-updated', false);
    }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
