const { ipcRenderer } = require('electron');

// Variables for edit mode management
let editMode = false;      
let editIndex = null;      

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const preset = params.get('dest');
  if (preset) {
    const destInput = document.getElementById('destination');
    if (destInput) destInput.value = preset; 
  }

  refreshItineraries();  // Load all existing itineraries

  // Handle form submission 
  const form = document.getElementById('itinerary-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();  // Prevent page reload

    // Extract form field values
    const destination = document.getElementById('destination').value.trim();
    const startDate   = document.getElementById('start-date').value;
    const endDate     = document.getElementById('end-date').value;
    const notes       = document.getElementById('notes').value.trim();

    // Validation 
    if (!destination || !startDate || !endDate) {
      alert('Please fill in destination, start date and end date.');
      return;
    }

    // UPDATE 
    if (editMode && editIndex !== null) {
      ipcRenderer.send('update-itinerary', { // this
        index: editIndex,                   // this
        destination, startDate, endDate, notes  // this
      });

      ipcRenderer.once('itinerary-updated', (event, ok) => {
        if (!ok) {
          alert('Failed to update itinerary.');
          return;
        }
        resetForm();          // Clear form fields
        refreshItineraries(); // Refresh itinerary list display
      });
      return;
    }

    // CREATE
    ipcRenderer.send('add-itinerary', { destination, startDate, endDate, notes }); // this 
    ipcRenderer.once('itinerary-added', () => {
      resetForm();          // Clear form fields
      refreshItineraries(); // Refresh itinerary list display
    });
  });

  // Cancel edit button event handler
  document.addEventListener('click', (e) => {
    if (e.target && e.target.matches('.btn-cancel-edit')) {
      resetForm();  // Exit edit mode
    }
  });
});

// READ 
// Function to request itinerary data from main process
function refreshItineraries() {
  ipcRenderer.send('get-itineraries');  // this
}

// Receive itinerary data from main process
ipcRenderer.on('itineraries-data', (event, itineraries) => {
  renderItineraryList(itineraries);  // Display in UI
});

// Display itinerary list in the page
function renderItineraryList(itineraries) {
  const wrap = document.getElementById('itinerary-list');
  if (!wrap) return;

  wrap.innerHTML = '';  // Clear existing content

  // Display message if no itineraries exist
  if (!itineraries || itineraries.length === 0) {
    wrap.innerHTML = '<p>No itineraries yet. Add one above. ✨</p>';
    return;
  }

  // Create card for each itinerary
  itineraries.forEach((it, i) => {
    const card = document.createElement('div');
    card.className = 'country-card';
    card.innerHTML = `
      <h3>${it.destination}</h3>
      <p><strong>Start:</strong> ${it.startDate}</p>
      <p><strong>End:</strong> ${it.endDate}</p>
      <p><strong>Notes:</strong> ${it.notes ? it.notes : '—'}</p>
      <div class="card-actions">
        <button class="btn btn-edit" data-index="${i}">Edit</button>
        <button class="btn btn-delete" data-index="${i}">Delete</button>
      </div>
    `;
    wrap.appendChild(card);
  });

  // Setup event listeners for Edit buttons
  wrap.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => {
      const index = Number(btn.getAttribute('data-index'));
      startEdit(index);  // Enter edit mode
    });
  });

  // Setup event listeners for Delete buttons
  wrap.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const index = Number(btn.getAttribute('data-index'));
      handleDelete(index);  // Delete itinerary
    });
  });
}

// Enter edit mode - populate form with existing data
function startEdit(index) {
  ipcRenderer.once('itineraries-data', (event, itineraries) => {
    const item = itineraries[index];
    if (!item) return;

    // Populate form with data to be edited
    document.getElementById('destination').value = item.destination || '';
    document.getElementById('start-date').value  = item.startDate || '';
    document.getElementById('end-date').value    = item.endDate || '';
    document.getElementById('notes').value       = item.notes || '';

    // Activate edit mode
    editMode  = true;
    editIndex = index;

    // Update UI - change button text, add cancel button
    const submitBtn = document.querySelector('.form-submit-btn');
    submitBtn.textContent = 'Update Itinerary';
    addCancelButton();
    window.scrollTo({ top: 0, behavior: 'smooth' });  // Scroll to top
  });

  ipcRenderer.send('get-itineraries');
}

// Handle itinerary deletion
function handleDelete(index) {
  if (!Number.isInteger(index)) return;
  if (!confirm('Are you sure you want to delete this itinerary?')) return;


  // DELETE
  // Send delete request to main process
  ipcRenderer.send('delete-itinerary', index); // This
  ipcRenderer.once('itinerary-deleted', (event, ok) => {
    if (!ok) {
      alert('Failed to delete itinerary.');
      return;
    }
    refreshItineraries();  // Refresh list after deletion
  });
}

// Add cancel button to form (for edit mode)
function addCancelButton() {
  if (document.querySelector('.btn-cancel-edit')) return;  // Prevent duplicate buttons
    
  const form = document.getElementById('itinerary-form');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-secondary btn-cancel-edit';
  cancel.style.marginLeft = '10px';
  cancel.textContent = 'Cancel';
  form.querySelector('.form-submit-btn').after(cancel);  // Position next to submit button
}

// Reset form to initial state (after submit or cancel)
function resetForm() {
  document.getElementById('itinerary-form').reset();  // Clear all input fields
  editMode = false;   // Exit edit mode
  editIndex = null;   // Clear edit index
  const submitBtn = document.querySelector('.form-submit-btn');
  if (submitBtn) submitBtn.textContent = 'Add Itinerary';  // Restore button text
  const cancel = document.querySelector('.btn-cancel-edit');
  if (cancel) cancel.remove();  // Remove cancel button
}