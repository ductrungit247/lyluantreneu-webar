import { Suspense, useEffect, useState, forwardRef, useRef } from "react";
import { ARAnchor, ARView } from "react-three-mind";
import { useVideoTexture, useTexture } from "@react-three/drei";

import mind from "./assets/target.mind";
import videoUrl from "./assets/video.mp4";
import fallbackURL from "./assets/target.png";

// --- CÁC COMPONENT PHỤ (Định nghĩa ở đây để file tự chứa) ---

function PlaneBox({ aspectRatio, ...props }) {
  const height = 1 / aspectRatio;
  return (
    <mesh {...props}>
      <boxGeometry args={[1, height, 0.3]} />
      <meshStandardMaterial color="orange" />
    </mesh>
  );
}

const Plane = forwardRef(function Plane({ aspectRatio, muted, ...props }, ref) {
  const height = 1 / aspectRatio;
  return (
    <mesh {...props}>
      <boxGeometry args={[1, height, 0.001]} />
      <Suspense fallback={<FallbackMaterial url={fallbackURL} />}>
        <VideoMaterial url={videoUrl} ref={ref} muted={muted} />
      </Suspense>
    </mesh>
  );
});

const VideoMaterial = forwardRef(function VideoMaterial({ url, muted }, ref) {
  // Bắt đầu video, lặp lại và tuân theo trạng thái `muted`
  const texture = useVideoTexture(url, { start: true, loop: true, muted });
  ref.current = texture.image;
  return <meshBasicMaterial map={texture} toneMapped={false} />;
});

function FallbackMaterial({ url }) {
  const texture = useTexture(url);
  return <meshBasicMaterial map={texture} toneMapped={false} />;
}


// --- COMPONENT APP CHÍNH ---

function App() {
  const [experienceStarted, setExperienceStarted] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(16 / 9); // Mặc định là 16:9
  const videoRef = useRef();

  // Effect để đọc thông tin video và cập nhật tỷ lệ
  useEffect(() => {
    // Chỉ chạy effect khi trải nghiệm đã bắt đầu và ref đã có
    if (!experienceStarted || !videoRef.current) return;
    const video = videoRef.current;

    const handleMetadata = () => {
      const realAspectRatio = video.videoWidth / video.videoHeight;
      setAspectRatio(realAspectRatio);
    };

    video.addEventListener('loadedmetadata', handleMetadata);
    
    // Nếu metadata đã được load từ trước, chạy hàm thủ công
    if (video.readyState >= 1) {
      handleMetadata();
    }

    // Dọn dẹp listener
    return () => {
      video.removeEventListener('loadedmetadata', handleMetadata);
    };
  }, [experienceStarted, videoRef]);

  // Hàm xử lý khi người dùng nhấn nút "Bắt đầu"
  const handleStart = () => {
    setExperienceStarted(true);
    // Sau khi người dùng tương tác, chúng ta có thể bật âm thanh
    setIsMuted(false);
    
    // Cố gắng phát video ngay, bỏ qua lỗi nếu trình duyệt chặn
    if (videoRef.current) {
        videoRef.current.play().catch(() => {});
    }
  };
  
  // Hàm xử lý bật/tắt tiếng
  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  // Hàm xử lý khi tìm thấy target
  const handleAnchorFound = () => {
    if (videoRef.current) videoRef.current.play();
  };

  // Hàm xử lý khi mất target
  const handleAnchorLost = () => {
    if (videoRef.current) videoRef.current.pause();
  };
  
  // Hiển thị màn hình chờ nếu trải nghiệm chưa bắt đầu
  if (!experienceStarted) {
    return (
      <div className="start-screen">
        <h1>AR Video Experience</h1>
        <p>Nhấn để bắt đầu và bật âm thanh</p>
        <button className="start-button" onClick={handleStart}>Bắt đầu</button>
      </div>
    );
  }

  // Hiển thị trải nghiệm AR sau khi đã bắt đầu
  return (
    <>
      <div className="button-container">
        <button onClick={toggleSound}>
          {isMuted ? "Unmute" : "Mute"}
        </button>
      </div>

      <ARView
        imageTargets={mind}
        filterMinCF={1}
        filterBeta={10000}
        missTolerance={0}
        warmupTolerance={0}
      >
        <ambientLight />
        <pointLight position={[10, 10, 10]} />
        <ARAnchor
          target={0}
          onAnchorFound={handleAnchorFound}
          onAnchorLost={handleAnchorLost}
        >
          <PlaneBox position={[0, 0, 0.15]} aspectRatio={aspectRatio} />
          <Plane position={[0, 0, 0.3]} ref={videoRef} aspectRatio={aspectRatio} muted={isMuted} />
        </ARAnchor>
      </ARView>
    </>
  );
}

export default App;