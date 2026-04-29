// Random number page logic validates the range and generates an inclusive random number.
(function () {
  // The script exits early if the random number form is not present.
  const numberForm = document.getElementById("numberForm");
  const minNumberInput = document.getElementById("minNumber");
  const maxNumberInput = document.getElementById("maxNumber");
  const numberResult = document.getElementById("numberResult");
  const numberResultSubtext = document.getElementById("numberResultSubtext");

  if (!numberForm || !minNumberInput || !maxNumberInput || !numberResult || !numberResultSubtext || !window.DecisionMakerApp) {
    return;
  }

  // This function creates a number within the inclusive min and max range.
  function generateRandomNumber(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // Form submission validates inputs before showing the generated result.
  numberForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const min = Number(minNumberInput.value);
    const max = Number(maxNumberInput.value);

    if (Number.isNaN(min) || Number.isNaN(max)) {
      numberResult.textContent = "-";
      numberResultSubtext.textContent = "Enter valid numeric values for both fields.";
      return;
    }

    if (min > max) {
      numberResult.textContent = "-";
      numberResultSubtext.textContent = "Minimum must be less than or equal to maximum.";
      return;
    }

    const randomNumber = generateRandomNumber(min, max);

    numberResult.textContent = String(randomNumber);
    numberResultSubtext.textContent = "Generated from the inclusive range " + min + " to " + max + ".";
    window.DecisionMakerApp.playDecisionSound();
  });
})();
