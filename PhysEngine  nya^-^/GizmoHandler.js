window.initDragHandlers = function (getSelectedElement, getGizmoState, updateGizmoPos) {
    let dragging = null; // "x" or "y"
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let startAngle = 0;
    let startWidth = 0;
    let startHeight = 0;
    let startObjAttributes = null;

    function startDrag(e, axis) {
    const selectedElement = getSelectedElement();
    if (!selectedElement) return;
    e.preventDefault();
    dragging = axis;
    startX = e.clientX;
    startY = e.clientY;

    // store current objectAttributes state
    startObjAttributes = JSON.parse(JSON.stringify(selectedElement._attributes));

    // position
    startLeft = startObjAttributes.transform.pos.x;
    startTop = startObjAttributes.transform.pos.y;

    // rotation
    const rect = selectedElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    startAngle = Math.atan2(startY - centerY, startX - centerX);

    // scaling
    startWidth = startObjAttributes.transform.scale.x * selectedElement.offsetWidth;
    startHeight = startObjAttributes.transform.scale.y * selectedElement.offsetHeight;

    document.addEventListener("mousemove", onDrag);
    document.addEventListener("mouseup", stopDrag);
    }

    function onDrag(e) {
        const selectedElement = getSelectedElement();
        if (!dragging || !selectedElement) return;

        const gizmoState = getGizmoState();
        let objAttributes = selectedElement._attributes;

        if (gizmoState === "pos") {
            // MOVE
            if (dragging === "x") {
                let deltaX = e.clientX - startX;
                objAttributes.transform.pos.x = startLeft + deltaX;
            }
            if (dragging === "y") {
                let deltaY = e.clientY - startY;
                objAttributes.transform.pos.y = startTop + deltaY;
            }
        } else if (gizmoState === "rot") {
            // ROTATE
            const rect = selectedElement.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const currentAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);
            const deltaAngle = currentAngle - startAngle;

            // update rotation in attributes only
            const degrees = deltaAngle * (180 / Math.PI);
            objAttributes.transform.rot = degrees;
        } else if (gizmoState === "scale") {
            // SCALE (dragging in X changes width, Y changes height)
            if (dragging === "x") {
                let deltaX = e.clientX - startX;
                let newWidth = startWidth + deltaX;
                objAttributes.transform.scale.x = newWidth / selectedElement.offsetWidth;
            }
            if (dragging === "y") {
                let deltaY = e.clientY - startY;
                let newHeight = startHeight + deltaY;
                objAttributes.transform.scale.y = newHeight / selectedElement.offsetHeight;
            }
        }
    }

    function stopDrag() {
        dragging = null;
        document.removeEventListener("mousemove", onDrag);
        document.removeEventListener("mouseup", stopDrag);
    }

    // add listeners for the visual elements
    posVisualX.addEventListener("mousedown", (e) => startDrag(e, "x"));
    posVisualY.addEventListener("mousedown", (e) => startDrag(e, "y"));
    rotateVisual.addEventListener("mousedown", (e) => startDrag(e, "x"));
    scaleVisualX.addEventListener("mousedown", (e) => startDrag(e, "x"));
    scaleVisualY.addEventListener("mousedown", (e) => startDrag(e, "y"));
};
