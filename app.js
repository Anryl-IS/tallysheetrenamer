const areaInput = document.getElementById('areaInput');
const dateInput = document.getElementById('dateInput');

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');

const previewSection = document.getElementById('previewSection');
const fileTableBody = document.getElementById('fileTableBody');
const fileCount = document.getElementById('fileCount');
const downloadBtn = document.getElementById('downloadBtn');

let selectedFiles = [];

// Format Date value correctly initially
const today = new Date();
const yyyy = today.getFullYear();
const mm = String(today.getMonth() + 1).padStart(2, '0');
const dd = String(today.getDate()).padStart(2, '0');
dateInput.value = `${yyyy}-${mm}-${dd}`;

// Utility to format file size
function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

// Generate new name based on format: AREA-DATE-DRAWTIME
function getNewName(fileObj, index, totalFiles) {
    let area = areaInput.value.trim().toUpperCase() || 'AREA';
    let dateVal = dateInput.value || 'DATE';
    let drawtime = fileObj.drawtime;
    
    let extension = fileObj.file.name.slice((Math.max(0, fileObj.file.name.lastIndexOf(".")) || Infinity));
    let suffix = totalFiles > 1 ? `-${index + 1}` : '';
    
    return `${area}-${dateVal}-${drawtime}${suffix}${extension}`;
}

function updatePreview() {
    fileTableBody.innerHTML = '';
    
    if (selectedFiles.length === 0) {
        previewSection.classList.add('hidden');
        downloadBtn.disabled = true;
        return;
    }
    
    previewSection.classList.remove('hidden');
    fileCount.textContent = selectedFiles.length;
    downloadBtn.disabled = false;
    
    selectedFiles.forEach((fileObj, index) => {
        const newName = getNewName(fileObj, index, selectedFiles.length);
        
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td>${fileObj.file.name}</td>
            <td>
                <div class="input-field" style="min-width: 100px; max-width: 120px;">
                    <select class="row-drawtime" data-index="${index}" style="padding: 0.5rem; background-position: right 0.5rem center;">
                        <option value="10:30" ${fileObj.drawtime === '10:30' ? 'selected' : ''}>10:30</option>
                        <option value="2PM" ${fileObj.drawtime === '2PM' ? 'selected' : ''}>2PM</option>
                        <option value="3PM" ${fileObj.drawtime === '3PM' ? 'selected' : ''}>3PM</option>
                        <option value="5PM" ${fileObj.drawtime === '5PM' ? 'selected' : ''}>5PM</option>
                        <option value="7PM" ${fileObj.drawtime === '7PM' ? 'selected' : ''}>7PM</option>
                        <option value="9PM" ${fileObj.drawtime === '9PM' ? 'selected' : ''}>9PM</option>
                    </select>
                </div>
            </td>
            <td class="new-name">${newName}</td>
            <td>${formatBytes(fileObj.file.size)}</td>
            <td>
                <button class="btn-icon remove-btn" title="Remove File" data-index="${index}">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M19 7L18.1327 19.1425C18.0579 20.1891 17.187 21 16.1378 21H7.86224C6.81296 21 5.94208 20.1891 5.86732 19.1425L5 7M10 11V17M14 11V17M15 7V4C15 3.44772 14.5523 3 14 3H10C9.44772 3 9 3.44772 9 4V7M4 7H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
            </td>
        `;
        
        fileTableBody.appendChild(tr);
    });
    
    // Add event listeners for drawtime selects
    document.querySelectorAll('.row-drawtime').forEach(select => {
        select.addEventListener('change', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            selectedFiles[idx].drawtime = e.currentTarget.value;
            updatePreview();
        });
    });

    // Add event listeners for remove buttons
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.currentTarget.getAttribute('data-index'));
            selectedFiles.splice(idx, 1);
            updatePreview();
        });
    });
}

// Input listeners to update preview immediately
[areaInput, dateInput].forEach(input => {
    input.addEventListener('input', updatePreview);
});

// File Handling
function handleFiles(files) {
    if (files.length > 0) {
        const newFileObjs = Array.from(files).map(file => ({
            file: file,
            drawtime: "10:30" // Default drawtime
        }));
        selectedFiles = [...selectedFiles, ...newFileObjs];
        updatePreview();
    }
}

browseBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    fileInput.value = ''; // Reset to allow same files again
});

// Drag and drop setup
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
});

dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles(files);
});

// Download ZIP
downloadBtn.addEventListener('click', async () => {
    if (selectedFiles.length === 0) return;
    
    const originalText = downloadBtn.innerHTML;
    downloadBtn.innerHTML = 'Packaging ZIP...';
    downloadBtn.disabled = true;
    
    try {
        const zip = new JSZip();
        
        selectedFiles.forEach((fileObj, index) => {
            const newName = getNewName(fileObj, index, selectedFiles.length);
            zip.file(newName, fileObj.file);
        });
        
        const content = await zip.generateAsync({ type: 'blob' });
        
        let area = areaInput.value.trim().toUpperCase() || 'AREA';
        let dateVal = dateInput.value || 'DATE';
        
        saveAs(content, `BatchRenamed_${area}_${dateVal}.zip`);
        
    } catch (error) {
        console.error("Error generating zip:", error);
        alert("Failed to generate ZIP file.");
    } finally {
        downloadBtn.innerHTML = originalText;
        downloadBtn.disabled = false;
        
        // Optionally clear the files after download
        // selectedFiles = [];
        // updatePreview();
    }
});
