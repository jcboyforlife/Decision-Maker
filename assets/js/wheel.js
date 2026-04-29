// Wheel-specific logic draws the canvas wheel and animates a spin to a selected choice.
(function () {
  // The wheel page exits early when its required DOM elements are absent.
  const canvas = document.getElementById("decisionWheelCanvas");
  const spinButton = document.getElementById("spinWheelButton");
  const wheelResult = document.getElementById("wheelResult");
  const wheelResultSubtext = document.getElementById("wheelResultSubtext");
  const wheelChoiceList = document.getElementById("wheelChoiceList");
  const wheelEmptyState = document.getElementById("wheelEmptyState");

  if (!canvas || !spinButton || !wheelResult || !wheelResultSubtext || !wheelChoiceList || !wheelEmptyState || !window.DecisionMakerApp) {
    return;
  }

  // Canvas context and state values drive drawing and animation.
  const context = canvas.getContext("2d");
  const wheelColors = ["#0f766e", "#f59e0b", "#2563eb", "#ef4444", "#9333ea", "#14b8a6", "#f97316", "#22c55e"];
  let choices = window.DecisionMakerApp.loadChoices();
  let currentRotation = 0;
  let isSpinning = false;

  // Helper returns the canvas center and radius based on its dimensions.
  function getWheelMetrics() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 18;

    return { centerX: centerX, centerY: centerY, radius: radius };
  }

  // The entire wheel is redrawn each frame using the current rotation angle.
  function drawWheel(rotation) {
    const metrics = getWheelMetrics();
    const sliceAngle = choices.length ? (Math.PI * 2) / choices.length : Math.PI * 2;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(metrics.centerX, metrics.centerY);
    context.rotate(rotation);

    if (!choices.length) {
      context.beginPath();
      context.arc(0, 0, metrics.radius, 0, Math.PI * 2);
      context.fillStyle = "#dbe4f0";
      context.fill();
      context.fillStyle = "#102033";
      context.font = "700 28px Manrope";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("No choices", 0, 0);
      context.restore();
      return;
    }

    choices.forEach(function (choice, index) {
      const startAngle = index * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const middleAngle = startAngle + sliceAngle / 2;
      const color = wheelColors[index % wheelColors.length];

      context.beginPath();
      context.moveTo(0, 0);
      context.arc(0, 0, metrics.radius, startAngle, endAngle);
      context.closePath();
      context.fillStyle = color;
      context.fill();

      context.save();
      context.rotate(middleAngle);
      context.textAlign = "right";
      context.fillStyle = "#ffffff";
      context.font = "700 24px Manrope";
      context.fillText(choice.slice(0, 18), metrics.radius - 24, 8);
      context.restore();
    });

    context.beginPath();
    context.arc(0, 0, 62, 0, Math.PI * 2);
    context.fillStyle = "#ffffff";
    context.fill();

    context.beginPath();
    context.arc(0, 0, 24, 0, Math.PI * 2);
    context.fillStyle = "#102033";
    context.fill();

    context.restore();
  }

  // The choice list on the side mirrors the current saved choices array.
  function renderChoiceList() {
    wheelChoiceList.innerHTML = "";

    if (!choices.length) {
      wheelEmptyState.hidden = false;
      return;
    }

    wheelEmptyState.hidden = true;

    choices.forEach(function (choice) {
      const listItem = document.createElement("li");
      listItem.className = "choice-item";

      const text = document.createElement("span");
      text.className = "choice-item-text";
      text.textContent = choice;

      listItem.appendChild(text);
      wheelChoiceList.appendChild(listItem);
    });
  }

  // A cubic easing curve makes the spin decelerate smoothly.
  function easeOutCubic(progress) {
    return 1 - Math.pow(1 - progress, 3);
  }

  // The selected index is aligned with the pointer at the top of the wheel.
  function spinWheel() {
    if (isSpinning || !choices.length) {
      return;
    }

    isSpinning = true;
    spinButton.disabled = true;
    wheelResult.textContent = "Spinning...";
    wheelResultSubtext.textContent = "The wheel is deciding for you.";

    const sliceAngle = (Math.PI * 2) / choices.length;
    const selectedIndex = Math.floor(Math.random() * choices.length);
    const selectedMiddle = selectedIndex * sliceAngle + sliceAngle / 2;
    const fullSpins = Math.PI * 2 * (5 + Math.random() * 2);
    const targetRotation = fullSpins - selectedMiddle;
    const startRotation = currentRotation;
    const duration = 4200;
    const startTime = performance.now();

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);

      currentRotation = startRotation + (targetRotation * easedProgress);
      drawWheel(currentRotation);

      if (progress < 1) {
        requestAnimationFrame(animate);
        return;
      }

      currentRotation = (startRotation + targetRotation) % (Math.PI * 2);
      drawWheel(currentRotation);
      isSpinning = false;
      spinButton.disabled = false;
      wheelResult.textContent = choices[selectedIndex];
      wheelResultSubtext.textContent = "The pointer landed on your selected choice.";
      window.DecisionMakerApp.playDecisionSound();
    }

    requestAnimationFrame(animate);
  }

  // External updates from the home page keep the wheel synchronized.
  function refreshChoices() {
    choices = window.DecisionMakerApp.loadChoices();
    renderChoiceList();
    drawWheel(currentRotation);
  }

  spinButton.addEventListener("click", spinWheel);
  window.addEventListener("resize", function () {
    drawWheel(currentRotation);
  });

  refreshChoices();
})();
