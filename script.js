import {
    GestureRecognizer,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const emojiResult = document.querySelector("#emojiResult");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");
const switchButton = document.querySelector("#switch");

let facingMode = "user"; // "user"=前面 / "environment"=背面
let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;

const emoji = {
    Thumb_Up: "👍",
    Thumb_Down: "👎",
    Closed_Fist: "✊",
    Open_Palm: "✋",
    Pointing_Up: "👆",
    Victory: "✌",
    ILoveYou: "🤟"
};

const names = {
    Thumb_Up: "いいね",
    Thumb_Down: "よくないね",
    Closed_Fist: "グー",
    Open_Palm: "パー",
    Pointing_Up: "指差し",
    Victory: "ピース",
    ILoveYou: "アイラブユー",
    None: "判定なし"
};

const colors = {
    Thumb_Up: "orange",
    Thumb_Down: "black",
    Closed_Fist: "gray",
    Open_Palm: "blue",
    Pointing_Up: "purple",
    Victory: "gold",
    ILoveYou: "pink"
};

// AIモデルの準備
async function setupAI() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

    recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
        },
        runningMode: "VIDEO",
        numHands: 1
    });
}

// カメラの起動
async function startCamera() {
    if (running) return;

    startButton.disabled = true;
    stopButton.disabled = true;

    try {
        status.textContent = "AIモデルを準備しています...";
        if (!recognizer) {
            await setupAI();
        }

        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: facingMode
            },
            audio: false
        });

        // 前面カメラのときだけ左右反転（鏡のように表示）
        camera.style.transform = facingMode === "user" ? "scaleX(-1)" : "none";
        camera.srcObject = stream;
        await camera.play();

        lastTime = -1;
        running = true;
        status.textContent = "カメラ起動中";
        stopButton.disabled = false;

        detectGesture();
    } catch (error) {
        stopCamera();
        status.textContent = error.message;
        console.error(error);
    }
}

// AIによるジェスチャー認識
function detectGesture() {
    if (!running) return;

    if (camera.readyState >= 2 && camera.currentTime !== lastTime) {
        lastTime = camera.currentTime;

        const prediction = recognizer.recognizeForVideo(
            camera,
            performance.now()
        );
        const hand = prediction.gestures[0]?.[0];

        if (hand) {
            const gesture = hand.categoryName;

            // 認識結果を表示（日本語名・絵文字・スコア）
            result.textContent = names[gesture] || gesture;
            emojiResult.textContent = emoji[gesture] || "";
            score.textContent = Math.round(hand.score * 100) + "%";

            changeBackground(gesture);
        } else {
            result.textContent = "未認識";
            emojiResult.textContent = "";
            score.textContent = "";
        }
    }

    frameId = requestAnimationFrame(detectGesture);
}

// カメラ停止
function stopCamera() {
    running = false;
    cancelAnimationFrame(frameId);

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    camera.srcObject = null;
    result.textContent = "未認識";
    emojiResult.textContent = "";
    score.textContent = "";
    status.textContent = "カメラ停止中";
    document.body.style.backgroundColor = ""; // 背景色を元に戻す
    startButton.disabled = false;
    stopButton.disabled = true;
}

// 前面・背面カメラの切り替え
async function switchCamera() {
    facingMode = facingMode === "user" ? "environment" : "user";
    if (running) {
        stopCamera();
        await startCamera();
    }
}

// ジェスチャーによる背景色の変更
function changeBackground(gesture) {
    const color = colors[gesture];
    if (color) {
        document.body.style.backgroundColor = color;
    }
}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);
switchButton.addEventListener("click", switchCamera);
stopButton.disabled = true;
