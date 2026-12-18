const objectHolder = document.getElementById("Object-Container");
const inspector = document.getElementById("InspectorWindow");
const inspectorNameInput = document.getElementById("Object-Name");
const inspectorKinematicToggle = document.getElementById("isKinematic-toggle");
const inspectorGravityInput = document.getElementById("gravity-input");
var axisVisual = document.getElementById("Axis-Visual");
let selectedElement = null;
let copiedObject = null;
let gizmoState = "pos";
let isInRunState = false;
const posVisualX = document.getElementById("red-arrow-axis");
const posVisualY = document.getElementById("green-arrow-axis");
const rotateVisual = document.getElementById("rotate-visual");
const scaleVisualX = document.getElementById("scale-arrow-x");
const scaleVisualY = document.getElementById("scale-arrow-y");

const EngineCore = {
    objects: [],
    currentTime: 0,
    deltaTime: 0,
    lastTime: performance.now(),

    timeLogic() {
        this.currentTime = performance.now();
        this.deltaTime = this.currentTime - this.lastTime;
        this.deltaTime = Math.min(this.deltaTime, 0.05); //cap at 50ms
        this.lastTime = this.currentTime;
    },
    start() {
        const loop = () => {
            this.timeLogic();
            updateScene();
            if (!isInRunState) {
                updateGizmoPos();
                updateInspector();
            } else {
                if (EngineCore.objects.length === 0) return;
                physicsUpdate(EngineCore.deltaTime);
            }

            requestAnimationFrame(loop);
        };

        loop();
        document.dispatchEvent(new Event("EngineCore/started"));
    },
};

function setRunState(state) {
    if (state === "run" && EngineCore.objects.length > 0) {
        deselectAll();
        isInRunState = true;
        document.getElementById("Run-Btn").style.display = "none";
        document.getElementById("Stop-Btn").style.display = "block";
    } else if (state === "stop") {
        isInRunState = false;
        document.getElementById("Run-Btn").style.display = "block";
        document.getElementById("Stop-Btn").style.display = "none";
    }
}


function updateScene() {
    //if (EngineCore.objects.length === 0) return;
    for (const obj of EngineCore.objects) {
        //update transform attr
        obj.style.left = obj._attributes.transform.pos.x + "px";
        obj.style.top = obj._attributes.transform.pos.y + "px";
        obj.style.transform = `rotate(${obj._attributes.transform.rot}rad) scale(${obj._attributes.transform.scale.x}, ${obj._attributes.transform.scale.y})`;
        //update looks attr
        obj.style.filter = `sepia(${obj._attributes.color.sepia}) saturate(${obj._attributes.color.saturate}) hue-rotate(${obj._attributes.color.hue}deg) brightness(${obj._attributes.color.brightness}%)`;
    }
}

function updateGizmoPos() {
    if (!selectedElement) return;

    const rect = selectedElement.getBoundingClientRect();
    axisVisual.style.left =
        rect.left + window.scrollX + rect.width / 2 - axisVisual.offsetWidth / 2 + "px";
    axisVisual.style.top =
        rect.top + window.scrollY + rect.height / 2 - axisVisual.offsetHeight / 2 + "px";
}

function updateInspector() {
    if (!selectedElement) return;
    document.getElementById("pos-x").value = selectedElement._attributes.transform.pos.x;
    document.getElementById("pos-y").value = selectedElement._attributes.transform.pos.y;
    document.getElementById("rot").value = selectedElement._attributes.transform.rot;
    document.getElementById("scale-x").value = selectedElement._attributes.transform.scale.x;
    document.getElementById("scale-y").value = selectedElement._attributes.transform.scale.y;
}


//------------------------------------------------------------------

function AddObject(name, attributes = null, texturePath = null) {
    var obj = document.createElement("img");
    var icon = texturePath || 'Images/' + name + ".png";
    obj.onerror = function () {
        alert("Error: Texture path does not exist on object: " + name);
        obj.remove();
    };
    obj.src = icon;
    obj.style.position = "absolute"; // needed for dragging
    obj.onclick = function () {
       if (!isInRunState) selectObject(obj);
    };
    obj._attributes = JSON.parse(JSON.stringify(attributes || objData));
    if (!attributes) {
        obj._attributes.transform.pos.x = window.innerWidth / 2 - 50;
        obj._attributes.transform.pos.y = window.innerHeight / 2 - 50;
    }
    EngineCore.objects.push(obj);
    objectHolder.appendChild(obj);
    updateObjectName(obj, obj._attributes.name || name);
    return obj;
}

function copySelectedObject() {
    if (!selectedElement || isInRunState) return;
    copiedObject = {
        attributes: JSON.parse(JSON.stringify(selectedElement._attributes)),
        texturePath: selectedElement.src
    };
}

function pasteCopiedObject() {
    if (!copiedObject || isInRunState) return;
    const attributes = JSON.parse(JSON.stringify(copiedObject.attributes));
    attributes.transform.pos.x += 20;
    attributes.transform.pos.y += 20;
    attributes.velocity = { x: 0, y: 0 };
    const duplicate = AddObject(attributes.name, attributes, copiedObject.texturePath);
    selectObject(duplicate);
}

function updateObjectName(element, str) {
    let cleanedName = str.trim();
    let i = 1;
    while (EngineCore.objects.some(obj => obj !== element && obj._attributes.name === cleanedName)) {
        cleanedName = `${str}(${i++})`;
    }
    element._attributes.name = cleanedName;
}

function selectObject(element) {
    if (selectedElement) {
        selectedElement.style.filter = ""; //hides the select outline
    }
    selectedElement = element;
    element.style.filter = "drop-shadow(0 0 15px pink) drop-shadow(0 0 15px pink)";
    axisVisual.style = "display:block";
    inspector.style.display = "block";
    inspectorNameInput.value = selectedElement._attributes.name;
    inspectorKinematicToggle.checked = selectedElement._attributes.phys.isKinematic;
    inspectorGravityInput.value = selectedElement._attributes.phys.gravity;
}

function deselectAll() {
    if (selectedElement) {
        selectedElement.style.filter = "";
    }
    selectedElement = null;
    axisVisual.style = "display:none";
    inspector.style.display = "none";
}

function deleteSelected() {
    objectHolder.removeChild(selectedElement);
    EngineCore.objects = EngineCore.objects.filter(obj => obj !== selectedElement);
    deselectAll();
}

function setGizmoState(s) {
    if (!["pos", "rot", "scale"].includes(s)) {
        console.warn("Unknown gizmo state:", s);
        return;
    }
    gizmoState = s;
    showGizmoVisual();
}

function showGizmoVisual() {
    posVisualX.style.display = "none";
    posVisualY.style.display = "none";
    rotateVisual.style.display = "none";
    scaleVisualX.style.display = "none";
    scaleVisualY.style.display = "none";

    if (gizmoState === "pos") {
        posVisualX.style.display = "block";
        posVisualY.style.display = "block";
    } else if (gizmoState === "rot") {
        rotateVisual.style.display = "block";
    } else if (gizmoState === "scale") {
        scaleVisualX.style.display = "block";
        scaleVisualY.style.display = "block";
    }
}

function setObjectColor(element, str) { 
    const e = element._attributes.color;
    switch (str.toLowerCase()) {
        case "white":
            e.sepia = 0;
            e.saturate = 0;
            e.hue = 0;
            e.brightness = 100;
            break;
        case "black":
            e.sepia = 0;
            e.saturate = 0;
            e.hue = 0;
            e.brightness = 0;
            break;
        case "grey":
            e.sepia = 0;
            e.saturate = 100;
            e.hue = 0;
            e.brightness = 15;
            break;
        case "green":
            e.sepia = 100;
            e.saturate = 100;
            e.hue = 50;
            e.brightness = 100;
            break;
        case "blue":
            e.sepia = 100;
            e.saturate = 100;
            e.hue = 167;
            e.brightness = 100;
            break;
        case "yellow":
            e.sepia = 100;
            e.saturate = 100;
            e.hue = 0;
            e.brightness = 100;
            break;
        case "cyan":
            e.sepia = 100;
            e.saturate = 100;
            e.hue = 92;
            e.brightness = 100;
            break;
        case "pink":
            e.sepia = 100;
            e.saturate = 100;
            e.hue = 250;
            e.brightness = 100;
            break;
        default:
            alert("Color not found");
            break;
    }
}

function KinematicToggleChange(checkbox) {
    console.log(checkbox.checked);
    if (checkbox.checked) {
        selectedElement._attributes.phys.isKinematic = true;
    } else {
        selectedElement._attributes.phys.isKinematic = false;
    }
}

function GravityInputChanged(gravityNum) {
    selectedElement._attributes.phys.gravity = gravityNum;
}



setGizmoState("pos");
window.addEventListener("scroll", updateGizmoPos);
window.addEventListener("resize", updateGizmoPos);
document.addEventListener("keydown", (event) => {
    const target = event.target;
    const isTextEntry = target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
    if (isTextEntry || isInRunState) return;

    if (event.ctrlKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        copySelectedObject();
    } else if (event.ctrlKey && !event.shiftKey && event.key.toLowerCase() === "v") {
        event.preventDefault();
        pasteCopiedObject();
    }
});
inspectorNameInput.addEventListener("change", () => {
    if (selectedElement) {
        updateObjectName(selectedElement, inspectorNameInput.value);
        inspectorNameInput.value = selectedElement._attributes.name;
    }
});
//document.getElementById("gizmo-rot-select").addEventListener("click", () => setGizmoState("rot"));
//document.getElementById("gizmo-scale-select").addEventListener("click", () => setGizmoState("scale"));
initDragHandlers(
    () => selectedElement,
    () => gizmoState,
    updateGizmoPos
);

EngineCore.start();