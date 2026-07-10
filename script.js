const CANVAS_SIZE = 1080;
const canvas = new fabric.Canvas('canvas', {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
    backgroundColor: '#0f172a',
    preserveObjectStacking: true // লেয়ার যেন উলটপালট না হয়
});

// DOM Elements
const upload = document.getElementById('upload');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const themeToggle = document.getElementById('themeToggle');
const exportQuality = document.getElementById('exportQuality');
const frameStyleSelect = document.getElementById('frameStyleSelect');
const frameThicknessInput = document.getElementById('frameThickness');
const inputName = document.getElementById('inputName');
const inputDesignation = document.getElementById('inputDesignation');
const applyTextBtn = document.getElementById('applyTextBtn');

let userImageObj = null;
let frameBorders = []; 
let textRibbonBG = null;
let nameTextObj = null;
let desigTextObj = null;

// [ফিক্স]: নিখুঁত ইন-বক্স ইমেজের জন্য মাস্কিং এরিয়া
function applyCanvasClipPath() {
    const thickness = parseInt(frameThicknessInput.value);
    canvas.clipPath = new fabric.Rect({
        left: thickness,
        top: thickness,
        width: CANVAS_SIZE - (thickness * 2),
        height: CANVAS_SIZE - (thickness * 2),
        absolutePositioned: true
    });
    canvas.renderAll();
}

// প্রিমিয়াম ফ্রেম রেন্ডার লজিক
function renderPremiumFrame() {
    // আগের বর্ডার ও রিবন ক্যানভাস থেকে রিমুভ করা
    if (frameBorders.length > 0) {
        frameBorders.forEach(border => canvas.remove(border));
        frameBorders = [];
    }
    if (textRibbonBG) canvas.remove(textRibbonBG);

    const thickness = parseInt(frameThicknessInput.value);
    const theme = frameStyleSelect.value;

    let borderColor, ribbonColor, nameColor, desigColor;
    if (theme === 'gold') {
        borderColor = '#d4af37'; ribbonColor = '#111827'; nameColor = '#facc15'; desigColor = '#94a3b8';
    } else if (theme === 'silver') {
        borderColor = '#cbd5e1'; ribbonColor = '#1e293b'; nameColor = '#ffffff'; desigColor = '#cbd5e1';
    } else {
        borderColor = '#2563eb'; ribbonColor = '#ffffff'; nameColor = '#1e293b'; desigColor = '#2563eb';
    }

    const commonProps = { fill: borderColor, selectable: false, evented: false };
    const topB = new fabric.Rect({ ...commonProps, left: 0, top: 0, width: CANVAS_SIZE, height: thickness });
    const bottomB = new fabric.Rect({ ...commonProps, left: 0, top: CANVAS_SIZE - thickness, width: CANVAS_SIZE, height: thickness });
    const leftB = new fabric.Rect({ ...commonProps, left: 0, top: 0, width: thickness, height: CANVAS_SIZE });
    const rightB = new fabric.Rect({ ...commonProps, left: CANVAS_SIZE - thickness, top: 0, width: thickness, height: CANVAS_SIZE });

    frameBorders = [topB, bottomB, leftB, rightB];
    
    // বর্ডার রেন্ডারিং এর সময় ক্লিপিং সাময়িক অফ রাখা যাতে বর্ডার কাটা না পড়ে
    const currentClip = canvas.clipPath;
    canvas.clipPath = null;
    
    frameBorders.forEach(b => canvas.add(b));

    const ribbonHeight = 140;
    textRibbonBG = new fabric.Rect({
        left: thickness + 15,
        top: CANVAS_SIZE - thickness - ribbonHeight - 15,
        width: CANVAS_SIZE - (thickness * 2) - 30,
        height: ribbonHeight,
        fill: ribbonColor,
        opacity: 0.95,
        selectable: false,
        evented: false,
        rx: 16, ry: 16
    });
    canvas.add(textRibbonBG);

    // লেয়ার অ্যারেঞ্জমেন্ট
    if (userImageObj) userImageObj.moveTo(0);
    textRibbonBG.bringToFront();
    frameBorders.forEach(b => b.bringToFront());

    if (nameTextObj) { nameTextObj.set({ fill: nameColor }); nameTextObj.bringToFront(); }
    if (desigTextObj) { desigTextObj.set({ fill: desigColor }); desigTextObj.bringToFront(); }

    updateTextsPosition();
    applyCanvasClipPath(); // বর্ডার ড্র শেষে ইমেজ লক করা
}

function updateTextsPosition() {
    if (!textRibbonBG) return;
    const ribbonCenterY = textRibbonBG.top + (textRibbonBG.height / 2);
    if (nameTextObj) { nameTextObj.set({ left: CANVAS_SIZE / 2, top: ribbonCenterY - 25 }); }
    if (desigTextObj) { desigTextObj.set({ left: CANVAS_SIZE / 2, top: ribbonCenterY + 25 }); }
}

// [আপডেট]: কাস্টম ইমেজ আপলোড ইঞ্জিন যেখানে ফুল রোটেট ও ক্রপ/রিসাইজ হ্যান্ডেল সচল
upload.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        fabric.Image.fromURL(event.target.result, function(img) {
            if (userImageObj) canvas.remove(userImageObj);

            userImageObj = img;
            const scale = Math.max(CANVAS_SIZE / img.width, CANVAS_SIZE / img.height) * 0.8; // সামান্য ছোট করে লোড করা যাতে হ্যান্ডেল দেখা যায়
            
            userImageObj.set({
                originX: 'center', originY: 'center',
                left: CANVAS_SIZE / 2, top: CANVAS_SIZE / 2,
                scaleX: scale, scaleY: scale,
                
                // এখানে হ্যান্ডেলগুলো সচল করা হলো যাতে ইউজার ড্র্যাগ, রোটেট ও ক্রপ সাইজ করতে পারে
                selectable: true,
                hasBorders: true,
                hasControls: true, 
                borderColor: '#3b82f6',
                cornerColor: '#ffffff',
                cornerStrokeColor: '#3b82f6',
                cornerSize: 24, // বড় হ্যান্ডেল যাতে মোবাইলেও সহজে ধরা যায়
                transparentCorners: false
            });

            canvas.add(userImageObj);
            
            downloadBtn.disabled = false;
            resetBtn.disabled = false;

            renderPremiumFrame(); 
            canvas.setActiveObject(userImageObj);
            canvas.renderAll();
        });
    };
    reader.readAsDataURL(file);
});

// টেক্সট মেকার
applyTextBtn.addEventListener('click', () => {
    const nameValue = inputName.value.trim().toUpperCase() || "YOUR NAME";
    const desigValue = inputDesignation.value.trim() || "Professional Title";

    if (!nameTextObj) {
        nameTextObj = new fabric.Text(nameValue, { originX: 'center', originY: 'center', fontSize: 36, fontWeight: 'bold', fontFamily: 'system-ui', selectable: false, evented: false });
        canvas.add(nameTextObj);
    } else { nameTextObj.set({ text: nameValue }); }

    if (!desigTextObj) {
        desigTextObj = new fabric.Text(desigValue, { originX: 'center', originY: 'center', fontSize: 24, fontStyle: 'italic', fontFamily: 'system-ui', selectable: false, evented: false });
        canvas.add(desigTextObj);
    } else { desigTextObj.set({ text: desigValue }); }

    renderPremiumFrame();
});

frameStyleSelect.addEventListener('change', renderPremiumFrame);
frameThicknessInput.addEventListener('input', renderPremiumFrame);

themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', currentTheme === 'light' ? 'dark' : 'light');
});

resetBtn.addEventListener('click', () => {
    if (userImageObj) canvas.remove(userImageObj);
    userImageObj = null;
    downloadBtn.disabled = true;
    resetBtn.disabled = true;
    upload.value = '';
    canvas.renderAll();
});

// হাই রেজোলিউশন প্রো এক্সপোর্ট
downloadBtn.addEventListener('click', function() {
    canvas.discardActiveObject();
    
    // ডাউনলোডের সময় ক্লিপিং সাময়িক সরিয়ে নিখুঁত রেন্ডার করা
    const savedClip = canvas.clipPath;
    canvas.clipPath = null;
    canvas.renderAll();

    const scaleMultiplier = parseFloat(exportQuality.value) || 1;
    const dataURL = canvas.toDataURL({
        format: 'png',
        quality: 1.0,
        multiplier: scaleMultiplier
    });

    const link = document.createElement('a');
    link.download = `Premium_Studio_Export_${Date.now()}.png`;
    link.href = dataURL;
    link.click();

    canvas.clipPath = savedClip;
    canvas.renderAll();
});

window.addEventListener('DOMContentLoaded', () => {
    renderPremiumFrame();
});