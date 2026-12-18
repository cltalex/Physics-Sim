let snapMode = false;

document.addEventListener("EngineCore/started", () => {
  document.querySelectorAll(".draggable").forEach(el => {
    dragLogic(el);
  });

  document.addEventListener("keydown", function(e) {
    if ((e.shiftKey || e.ctrlKey)) {
      snapMode = true;
    }
  });
  document.addEventListener("keyup", function(e) {
    if (!e.shiftKey && !e.ctrlKey) {
      snapMode = false;
    }
  });
});

function dragLogic(el) {
  let offsetX = 0;
  let offsetY = 0;
  let isDragging = false;

  el.addEventListener("mousedown", startDrag);

  function startDrag(e) {
    const inpu1 = document.getElementById('gravity-input');
    const inpu2 = document.getElementById('Object-Name');
    if (document.activeElement === inpu1) return;
    if (document.activeElement === inpu2) return;


    isDragging = true;
    offsetX = e.clientX - el.offsetLeft;
    offsetY = e.clientY - el.offsetTop;

    document.addEventListener("mousemove", drag);
    document.addEventListener("mouseup", stopDrag);
  }

  function drag(e) {
    if (!isDragging) return;
    updatePos(el, e.clientX - offsetX, e.clientY - offsetY);
  }

  function stopDrag() {
    isDragging = false;
    document.removeEventListener("mousemove", drag);
    document.removeEventListener("mouseup", stopDrag);
  }
}

function updatePos(element, x, y) {
  if (snapMode) {
    const num = window.innerHeight / 20;
    const num2 = window.innerWidth / 20;
    const final = Math.min(num, num2);
    const gridSize = final;
    const snapX = Math.round(x / gridSize) * gridSize;
    const snapY = Math.round(y / gridSize) * gridSize;
    element.style.position = "absolute";
    element.style.left = `${snapX}px`;
    element.style.top = `${snapY}px`;
  } else {
    element.style.position = "absolute";
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
  }
}
