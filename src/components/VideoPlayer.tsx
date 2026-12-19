import { videoUrl } from "@/lib/assets";

export function VideoPlayer({ videos, brandName }: { videos: string[]; brandName: string }) {
  if (videos.length === 0) {
    return <p className="muted">No campaign film is attached to this brand yet.</p>;
  }
  return (
    <div className="video-grid">
      {videos.map((file, i) => (
        <article className="card video-card" key={file}>
          <div className="eyebrow">Campaign film {videos.length > 1 ? i + 1 : ""}</div>
          <h3>
            {brandName} · {file.replace(/\.mp4$/i, "").replace(/_/g, " ")}
          </h3>
          <video controls playsInline preload="metadata" src={videoUrl(file)}>
            Your browser cannot play this campaign film.
          </video>
        </article>
      ))}
    </div>
  );
}
