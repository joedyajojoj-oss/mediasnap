import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { RateLimiterMemory } from "rate-limiter-flexible";
import ytdl from "@distube/ytdl-core";
import TiktokDL from "@tobyg74/tiktok-api-dl";
import instagramGetUrl from "instagram-url-direct";
import { TwitterDL } from "twitter-downloader";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Rate Limiter: 10 requests per minute per IP
  const rateLimiter = new RateLimiterMemory({
    points: 10,
    duration: 60,
  });

  const rateLimitMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    rateLimiter.consume(req.ip!)
      .then(() => next())
      .catch(() => res.status(429).json({ error: "Too Many Requests" }));
  };

  app.use(cors());
  app.use(helmet({
    contentSecurityPolicy: false,
  }));
  app.use(express.json());

  // API Routes
  app.post("/api/download", rateLimitMiddleware, async (req, res) => {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    try {
      // TIKTOK LOGIC (No Watermark)
      if (url.includes("tiktok.com") || url.includes("douyin.com")) {
        const result = await TiktokDL.Downloader(url, { version: "v2" });
        if (result.status === "success" && result.result) {
          const video = result.result;
          const formats = [];
          
          if (video.video) {
            const playAddr = Array.isArray(video.video.playAddr) ? video.video.playAddr : [video.video.playAddr];
            formats.push({
              quality: "No Watermark (HD)",
              url: playAddr[0],
              type: "mp4",
              ext: "mp4"
            });
          }

          if (video.music) {
            const playUrl = Array.isArray(video.music.playUrl) ? video.music.playUrl : [video.music.playUrl];
            formats.push({
              quality: "Audio MP3",
              url: playUrl[0],
              type: "mp3",
              ext: "mp3"
            });
          }

          return res.json({
            title: video.desc || "TikTok Video",
            thumbnail: video.author?.avatar || "",
            platform: "TikTok",
            formats
          });
        } else {
          throw new Error("TikTok extraction failed. Make sure the video is public and correctly formatted.");
        }
      }

      // YOUTUBE LOGIC
      if (ytdl.validateURL(url) || url.includes("youtube.com") || url.includes("youtu.be") || url.includes("/shorts/")) {
        const info = await ytdl.getInfo(url);
        const isShort = url.includes("/shorts/");
        
        // Duration check: Max 3 hours
        const duration = parseInt(info.videoDetails.lengthSeconds);
        if (duration > 10800) {
          return res.status(400).json({ error: "Video is too long (max 3 hours allowed)." });
        }

        const videoFormats = ytdl.filterFormats(info.formats, 'videoandaudio');
        const audioOnly = ytdl.filterFormats(info.formats, 'audioonly');

        const formats = [
          ...videoFormats.map(f => ({
            quality: f.qualityLabel || 'Video',
            url: f.url,
            type: "mp4",
            ext: "mp4"
          })),
          ...audioOnly.slice(0, 1).map(f => ({
            quality: 'Audio MP3',
            url: f.url,
            type: "mp3",
            ext: "mp3"
          }))
        ];

        return res.json({
          title: info.videoDetails.title,
          thumbnail: info.videoDetails.thumbnails[0].url,
          platform: isShort ? "YouTube Shorts" : "YouTube",
          formats
        });
      }

      // INSTAGRAM LOGIC
      if (url.includes("instagram.com")) {
        // Normalize Reels and other unique URL structures
        let normalizedUrl = url.split("?")[0]; // Remove query params
        if (normalizedUrl.includes("/reels/")) {
          normalizedUrl = normalizedUrl.replace("/reels/", "/reel/");
        }
        
        const isReel = url.includes("/reel/") || url.includes("/reels/");
        const result = await (instagramGetUrl as any)(normalizedUrl);
        
        if (result && result.url_list && result.url_list.length > 0) {
          const formats = result.url_list.map((item: string, i: number) => {
            const isVideo = item.includes(".mp4") || item.includes("video");
            return {
              quality: result.url_list.length > 1 ? `Media ${i + 1}` : (isReel ? "HD Video" : "High Quality"),
              url: item,
              type: isVideo ? "mp4" : "image",
              ext: isVideo ? "mp4" : "jpg"
            };
          });

          return res.json({
            title: isReel ? "Instagram Reel" : "Instagram Post",
            thumbnail: result.url_list[0], // Using the first media as thumbnail
            platform: isReel ? "Instagram Reels" : "Instagram",
            formats
          });
        } else {
          // Retry with original URL if normalized fails, or vice versa
          const fallbackResult = await (instagramGetUrl as any)(url);
          if (fallbackResult && fallbackResult.url_list && fallbackResult.url_list.length > 0) {
            const formats = fallbackResult.url_list.map((item: string, i: number) => {
              const isVideo = item.includes(".mp4") || item.includes("video");
              return {
                quality: fallbackResult.url_list.length > 1 ? `Media ${i + 1}` : (isReel ? "HD Video" : "High Quality"),
                url: item,
                type: isVideo ? "mp4" : "image",
                ext: isVideo ? "mp4" : "jpg"
              };
            });

            return res.json({
              title: isReel ? "Instagram Reel" : "Instagram Post",
              thumbnail: fallbackResult.url_list[0],
              platform: isReel ? "Instagram Reels" : "Instagram",
              formats
            });
          }
          throw new Error("Instagram extraction failed. Make sure the post/reel is public.");
        }
      }

      // TWITTER / X LOGIC
      if (url.includes("twitter.com") || url.includes("x.com")) {
        const result = (await TwitterDL(url)) as any;
        if (result.status === "success" && result.result) {
          const tweet = result.result;
          const formats = [];
          
          if (tweet.media && Array.isArray(tweet.media)) {
            tweet.media.forEach((m: any) => {
              if (m.videos && Array.isArray(m.videos)) {
                m.videos.forEach((v: any) => {
                  formats.push({
                    quality: v.quality || "HD",
                    url: v.url,
                    type: "mp4",
                    ext: "mp4"
                  });
                });
              } else if (m.type === "video" || m.type === "animated_gif") {
                formats.push({
                  quality: "Standard Quality",
                  url: m.url,
                  type: "mp4",
                  ext: "mp4"
                });
              } else if (m.type === "photo") {
                formats.push({
                  quality: "Original Photo",
                  url: m.url,
                  type: "image",
                  ext: "jpg"
                });
              }
            });
          }

          return res.json({
            title: tweet.description || "Twitter/X Content",
            thumbnail: tweet.media?.[0]?.url || tweet.media?.[0]?.thumbnail || "",
            platform: "Twitter/X",
            formats
          });
        } else {
          throw new Error(result.message || "Twitter/X extraction failed.");
        }
      }

      // FB (Placeholder logic for demo)
      if (url.includes("facebook.com")) {
        return res.status(400).json({ 
          error: "Full Facebook extraction requires specialized scrapers. TikTok, YouTube, Instagram, and Twitter/X are fully functional." 
        });
      }

      return res.status(400).json({ error: "Unsupported platform or invalid URL." });

    } catch (error: any) {
      console.error("Extraction error:", error.message);
      
      let message = "Failed to process media. Please check the URL and try again.";
      
      if (error.message.includes("private video")) {
        message = "This video is private and cannot be downloaded.";
      } else if (error.message.includes("Age-restricted")) {
        message = "This video is age-restricted and requires authentication.";
      } else if (error.message.includes("Video unavailable")) {
        message = "The video is unavailable or has been removed.";
      } else if (error.message.includes("Too Many Requests") || error.message.includes("429")) {
        message = "Rate limit reached by the platform provider. Please try again later.";
      }

      return res.status(error.status || 400).json({ error: message });
    }
  });

  // Proxy Endpoint for progress-aware downloads
  app.get("/api/proxy", async (req, res) => {
    const { url, filename } = req.query;

    if (!url || typeof url !== "string") {
      return res.status(400).send("URL is required");
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Platform returned ${response.status}`);

      const contentType = response.headers.get("content-type");
      const contentLength = response.headers.get("content-length");

      res.setHeader("Content-Disposition", `attachment; filename="${filename || 'download'}"`);
      if (contentType) res.setHeader("Content-Type", contentType);
      if (contentLength) res.setHeader("Content-Length", contentLength);

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No body");

      // Stream the data
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    } catch (error) {
      console.error("Proxy error:", error);
      res.status(500).send("Failed to stream file");
    }
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
