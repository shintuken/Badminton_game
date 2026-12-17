param(
  [int]$HeroId = 4,
  [Parameter(Mandatory=$true)][string]$Sheet,
  [Parameter(Mandatory=$true)][string]$Poses,
  [string]$OutDir = "dist\art\anime",
  [int]$TargetHeight = 420
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class SpriteSlicer {
    public static void SliceSheet(string sheetPath, int heroId, string[] poses, string outDir, int targetHeight) {
        using (var src = new Bitmap(sheetPath)) {
            int cols = poses.Length;
            int rows = 2;
            string[] sides = new[] { "front", "back" };
            int W = src.Width, H = src.Height;

            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    int cx0 = (int)Math.Round(W * (double)c / cols);
                    int cx1 = (int)Math.Round(W * (double)(c + 1) / cols);
                    int cy0 = (int)Math.Round(H * (double)r / rows);
                    int cy1 = (int)Math.Round(H * (double)(r + 1) / rows);
                    int cw = cx1 - cx0, ch = cy1 - cy0;

                    using (var cell = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
                        using (var g = Graphics.FromImage(cell)) {
                            g.DrawImage(src, new Rectangle(0, 0, cw, ch), new Rectangle(cx0, cy0, cw, ch), GraphicsUnit.Pixel);
                        }
                        string outPng = System.IO.Path.Combine(outDir, string.Format("{0}-{1}-{2}.png", heroId, sides[r], poses[c]));
                        ProcessCell(cell, outPng, targetHeight, string.Format("{0}-{1}-{2}", heroId, sides[r], poses[c]));
                    }
                }
            }
        }
    }

    static bool IsNearWhite(byte r, byte g, byte b, int minVal, int maxSpread) {
        int mx = Math.Max(r, Math.Max(g, b));
        int mn = Math.Min(r, Math.Min(g, b));
        return mn >= minVal && (mx - mn) <= maxSpread;
    }

    static void ProcessCell(Bitmap cell, string outPng, int targetHeight, string tag) {
        int w = cell.Width, h = cell.Height;
        var rect = new Rectangle(0, 0, w, h);
        var bd = cell.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        byte[] buf = new byte[Math.Abs(bd.Stride) * h];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
        int stride = bd.Stride;

        bool[] bg = new bool[w * h];
        var q = new Queue<int>();

        Action<int, int> trySeed = (x, y) => {
            int idx = y * w + x;
            if (bg[idx]) return;
            int off = y * stride + x * 4;
            if (IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 232, 28)) {
                bg[idx] = true;
                q.Enqueue(idx);
            }
        };

        for (int x = 0; x < w; x++) { trySeed(x, 0); trySeed(x, h - 1); }
        for (int y = 0; y < h; y++) { trySeed(0, y); trySeed(w - 1, y); }

        int[] dx4 = { 1, -1, 0, 0 };
        int[] dy4 = { 0, 0, 1, -1 };
        while (q.Count > 0) {
            int cur = q.Dequeue();
            int x = cur % w, y = cur / w;
            for (int k = 0; k < 4; k++) {
                int nx = x + dx4[k], ny = y + dy4[k];
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                int nidx = ny * w + nx;
                if (bg[nidx]) continue;
                int off = ny * stride + nx * 4;
                if (IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 232, 28)) {
                    bg[nidx] = true;
                    q.Enqueue(nidx);
                }
            }
        }

        // Also remove enclosed white/near-white background pockets (e.g. between braids, arms, legs, racket strings)
        // while protecting tiny bright eye specular highlights (small area near upper-center face).
        bool[] vis = new bool[w * h];
        var comp = new List<int>();
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int start = y * w + x;
                if (bg[start] || vis[start]) continue;
                int off = y * stride + x * 4;
                if (!IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 232, 26)) continue;
                comp.Clear();
                vis[start] = true;
                q.Enqueue(start);
                int cMinX = w, cMaxX = -1, cMinY = h, cMaxY = -1;
                while (q.Count > 0) {
                    int cur = q.Dequeue();
                    comp.Add(cur);
                    int cx = cur % w, cy = cur / w;
                    if (cx < cMinX) cMinX = cx; if (cx > cMaxX) cMaxX = cx;
                    if (cy < cMinY) cMinY = cy; if (cy > cMaxY) cMaxY = cy;
                    for (int k = 0; k < 4; k++) {
                        int nx = cx + dx4[k], ny = cy + dy4[k];
                        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                        int nidx = ny * w + nx;
                        if (bg[nidx] || vis[nidx]) continue;
                        int noff = ny * stride + nx * 4;
                        if (IsNearWhite(buf[noff + 2], buf[noff + 1], buf[noff], 232, 26)) {
                            vis[nidx] = true;
                            q.Enqueue(nidx);
                        }
                    }
                }
                // Check how pure-white the component's interior is (true bg pockets have avg minRGB >= 244)
                double avgMin = 0;
                foreach (int p in comp) {
                    int px = p % w, py = p / w, poff = py * stride + px * 4;
                    avgMin += Math.Min(buf[poff + 2], Math.Min(buf[poff + 1], buf[poff]));
                }
                avgMin /= comp.Count;
                // Keep tiny eye catchlights (< 45 px); clear all real white background pockets (>= 45 px & very bright)
                if (comp.Count >= 45 && avgMin >= 242) {
                    foreach (int p in comp) bg[p] = true;
                }
            }
        }

        // Apply alpha + soft 2px de-fringe around bg borders to eliminate any remaining white halo
        int minX = w, minY = h, maxX = -1, maxY = -1;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int idx = y * w + x;
                int off = y * stride + x * 4;
                if (bg[idx]) {
                    buf[off + 3] = 0;
                    continue;
                }
                int bgNeighbors = 0;
                for (int ky = -1; ky <= 1; ky++) {
                    for (int kx = -1; kx <= 1; kx++) {
                        if (kx == 0 && ky == 0) continue;
                        int nx = x + kx, ny = y + ky;
                        if (nx >= 0 && nx < w && ny >= 0 && ny < h && bg[ny * w + nx]) bgNeighbors++;
                    }
                }
                byte r = buf[off + 2], g = buf[off + 1], b = buf[off];
                byte alpha = 255;
                if (bgNeighbors > 0) {
                    int mn = Math.Min(r, Math.Min(g, b));
                    int mx = Math.Max(r, Math.Max(g, b));
                    if (mn > 190 && (mx - mn) < 48) {
                        double a = Math.Max(0.0, Math.Min(1.0, (242.0 - mn) / 56.0));
                        alpha = (byte)Math.Round(a * 255.0);
                        if (a > 0.08) {
                            buf[off + 2] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((r - 255.0 * (1.0 - a)) / a)));
                            buf[off + 1] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((g - 255.0 * (1.0 - a)) / a)));
                            buf[off]     = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((b - 255.0 * (1.0 - a)) / a)));
                        }
                    }
                }
                buf[off + 3] = alpha;
                if (alpha >= 70) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }
        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
        cell.UnlockBits(bd);

        if (maxX <= minX || maxY <= minY) throw new Exception("Empty foreground for " + tag);

        // Estimate feet center in bottom 18% of bbox
        int bw = maxX - minX + 1, bh = maxY - minY + 1;
        int feetTop = maxY - (int)(bh * 0.18);
        int fMin = w, fMax = -1;
        for (int y = feetTop; y <= maxY; y++) {
            for (int x = minX; x <= maxX; x++) {
                int off = y * stride + x * 4;
                if (buf[off + 3] >= 110) {
                    if (x < fMin) fMin = x;
                    if (x > fMax) fMax = x;
                }
            }
        }
        double center = (fMax >= fMin) ? (fMin + fMax) * 0.5 : (minX + maxX) * 0.5;
        double scale = Math.Min((double)targetHeight / bh, 488.0 / bw);
        int dw = Math.Max(1, (int)Math.Round(bw * scale));
        int dh = Math.Max(1, (int)Math.Round(bh * scale));
        int dx = (int)Math.Round(256.0 + (minX - center) * scale);
        int dy = 472 - dh;
        if (dx < 8) dx = 8;
        if (dx + dw > 504) dx = 504 - dw;
        if (dy < 8) dy = 8;

        using (var dest = new Bitmap(512, 512, PixelFormat.Format32bppArgb)) {
            using (var g = Graphics.FromImage(dest)) {
                g.Clear(Color.Transparent);
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                g.DrawImage(cell, new Rectangle(dx, dy, dw, dh), new Rectangle(minX, minY, bw, bh), GraphicsUnit.Pixel);
            }
            dest.Save(outPng, ImageFormat.Png);
        }
        Console.WriteLine(string.Format("{0}: bbox=({1},{2},{3},{4}) -> ({5},{6} {7}x{8})", tag, minX, minY, maxX, maxY, dx, dy, dw, dh));
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$poseArr = $Poses.Split(",") | ForEach-Object { $_.Trim() }
[SpriteSlicer]::SliceSheet((Resolve-Path $Sheet).Path, $HeroId, $poseArr, (Resolve-Path $OutDir).Path, $TargetHeight)

foreach ($side in @("front", "back")) {
  foreach ($pose in $poseArr) {
    $png = Join-Path $OutDir "$HeroId-$side-$pose.png"
    $webp = Join-Path $OutDir "$HeroId-$side-$pose.webp"
    & ffmpeg -loglevel error -y -i $png -c:v libwebp -lossless 0 -q:v 92 -pix_fmt yuva420p $webp
    if ($LASTEXITCODE -ne 0) { throw "ffmpeg failed for $png" }
    Remove-Item $png -Force
  }
}
Write-Output "Done converting $($poseArr.Count * 2) sprites to WebP."
