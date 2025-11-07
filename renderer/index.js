const { ipcRenderer } = require('electron');

// --- TRAVEL MEMORIES FUNCTIONALITY ---
document.addEventListener('DOMContentLoaded', function() {
    const photoUpload = document.getElementById('photoUpload');
    
    if (photoUpload) {
        photoUpload.addEventListener('change', function(e) {
            for (let file of e.target.files) {
                if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        addMemoryItem(e.target.result, file.name);
                    }
                    reader.readAsDataURL(file);
                }
            }
        });
    }
    
    // Initial check for empty state
    checkEmpty();
});

function addMemoryItem(imageSrc, fileName) {
    const memoryItem = document.createElement('div');
    memoryItem.className = 'memory-item';
    
    memoryItem.innerHTML = `
        <div class="memory-image">
            <img src="${imageSrc}" alt="${fileName}">
        </div>
        <div class="memory-info">
            <h4>${fileName.split('.')[0]}</h4>
            <button class="delete-btn" onclick="this.parentElement.parentElement.remove(); checkEmpty()">
                Delete
            </button>
        </div>
    `;

    document.getElementById('memoriesGrid').prepend(memoryItem);
    checkEmpty();
}

function checkEmpty() {
    const memoriesGrid = document.getElementById('memoriesGrid');
    const emptyMemories = document.getElementById('emptyMemories');
    
    if (memoriesGrid && emptyMemories) {
        const isEmpty = memoriesGrid.children.length === 0;
        emptyMemories.style.display = isEmpty ? 'block' : 'none';
    }
}