// Shared application utilities handle theme, storage, sound, and page-level interactions.
(function () {
  // Storage keys are centralized to avoid string duplication across the app.
  const STORAGE_KEYS = {
    choices: "decision-maker-choices",
    theme: "decision-maker-theme"
  };

  // Common selectors are resolved once after the DOM is ready.
  const themeToggle = document.getElementById("themeToggle");
  const root = document.documentElement;
  const currentPage = document.body.dataset.page;

  // Saved choices are loaded from localStorage with a safe JSON fallback.
  function loadChoices() {
    try {
      const savedChoices = localStorage.getItem(STORAGE_KEYS.choices);
      const parsedChoices = savedChoices ? JSON.parse(savedChoices) : [];
      return Array.isArray(parsedChoices) ? parsedChoices : [];
    } catch (error) {
      return [];
    }
  }

  // Choices are stored back into localStorage for later visits.
  function saveChoices(choices) {
    localStorage.setItem(STORAGE_KEYS.choices, JSON.stringify(choices));
  }

  // Theme is applied to the root element and stored for later visits.
  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  // A system preference fallback keeps the first visit feeling polished.
  function initializeTheme() {
    const storedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(storedTheme || (prefersDark ? "dark" : "light"));
  }

  // A short Web Audio chime replaces the need for an external sound file.
  function playDecisionSound() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      return;
    }

    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    const now = audioContext.currentTime;

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(440, now);
    oscillator.frequency.exponentialRampToValueAtTime(660, now + 0.12);
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.34);

    oscillator.onended = function () {
      audioContext.close();
    };
  }

  // Decision results are written into the shared result panel when present.
  function setDecisionResult(title, subtitle) {
    const resultElement = document.getElementById("decisionResult");
    const resultSubtextElement = document.getElementById("decisionResultSubtext");

    if (resultElement) {
      resultElement.textContent = title;
    }

    if (resultSubtextElement) {
      resultSubtextElement.textContent = subtitle;
    }
  }

  // Choice count appears in the home page hero statistics.
  function updateSavedChoiceCount(choices) {
    const countElement = document.getElementById("savedChoicesCount");

    if (countElement) {
      countElement.textContent = String(choices.length);
    }
  }

  // The home page list re-renders from the current saved choices array.
  function renderHomeChoiceList(choices) {
    const choiceList = document.getElementById("choiceList");

    if (!choiceList) {
      return;
    }

    choiceList.innerHTML = "";

    if (!choices.length) {
      const emptyState = document.createElement("li");
      emptyState.className = "empty-list";
      emptyState.textContent = "No choices yet. Add a few options to start making decisions.";
      choiceList.appendChild(emptyState);
      return;
    }

    choices.forEach(function (choice, index) {
      const listItem = document.createElement("li");
      listItem.className = "choice-item";

      const choiceText = document.createElement("span");
      choiceText.className = "choice-item-text";
      choiceText.textContent = choice;

      const removeButton = document.createElement("button");
      removeButton.className = "choice-remove";
      removeButton.type = "button";
      removeButton.textContent = "Remove";
      removeButton.setAttribute("aria-label", "Remove " + choice);
      removeButton.addEventListener("click", function () {
        const updatedChoices = loadChoices().filter(function (_, itemIndex) {
          return itemIndex !== index;
        });

        saveChoices(updatedChoices);
        renderHomeChoiceList(updatedChoices);
        updateSavedChoiceCount(updatedChoices);
        document.dispatchEvent(new CustomEvent("choicesUpdated", { detail: updatedChoices }));
      });

      listItem.appendChild(choiceText);
      listItem.appendChild(removeButton);
      choiceList.appendChild(listItem);
    });
  }

  // Home page behaviors are initialized only when those elements exist.
  function initializeHomePage() {
    const choiceForm = document.getElementById("choiceForm");
    const choiceInput = document.getElementById("choiceInput");
    const clearChoicesButton = document.getElementById("clearChoicesButton");
    const randomChoiceButton = document.getElementById("randomChoiceButton");
    const yesNoButton = document.getElementById("yesNoButton");
    const coinFlipButton = document.getElementById("coinFlipButton");

    if (!choiceForm || !choiceInput || !clearChoicesButton || !randomChoiceButton || !yesNoButton || !coinFlipButton) {
      return;
    }

    let choices = loadChoices();

    renderHomeChoiceList(choices);
    updateSavedChoiceCount(choices);

    choiceForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const newChoice = choiceInput.value.trim();

      if (!newChoice) {
        setDecisionResult("Enter a valid choice", "Blank entries are ignored to keep the list clean.");
        return;
      }

      choices = loadChoices();
      choices.push(newChoice);
      saveChoices(choices);
      renderHomeChoiceList(choices);
      updateSavedChoiceCount(choices);
      choiceInput.value = "";
      choiceInput.focus();
      document.dispatchEvent(new CustomEvent("choicesUpdated", { detail: choices }));
    });

    clearChoicesButton.addEventListener("click", function () {
      choices = [];
      saveChoices(choices);
      renderHomeChoiceList(choices);
      updateSavedChoiceCount(choices);
      setDecisionResult("Choices cleared", "Your saved list is now empty.");
      document.dispatchEvent(new CustomEvent("choicesUpdated", { detail: choices }));
    });

    randomChoiceButton.addEventListener("click", function () {
      choices = loadChoices();

      if (!choices.length) {
        setDecisionResult("No choices available", "Add at least one saved option before asking for a random pick.");
        return;
      }

      const selectedChoice = choices[Math.floor(Math.random() * choices.length)];
      playDecisionSound();
      setDecisionResult(selectedChoice, "Random choice selected from your saved options.");
    });

    yesNoButton.addEventListener("click", function () {
      const answer = Math.random() < 0.5 ? "Yes" : "No";
      playDecisionSound();
      setDecisionResult(answer, "Binary decision generated instantly.");
    });

    coinFlipButton.addEventListener("click", function () {
      const side = Math.random() < 0.5 ? "Heads" : "Tails";
      playDecisionSound();
      setDecisionResult(side, "Coin flip completed.");
    });
  }

  // Shared listeners keep the theme toggle and page behavior consistent.
  function initializeSharedUi() {
    initializeTheme();

    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(nextTheme);
      });
    }
  }

  // Public helpers are exposed for the wheel and number pages.
  window.DecisionMakerApp = {
    loadChoices: loadChoices,
    saveChoices: saveChoices,
    playDecisionSound: playDecisionSound
  };

  initializeSharedUi();

  if (currentPage === "home") {
    initializeHomePage();
  } else {
    updateSavedChoiceCount(loadChoices());
  }
})();
