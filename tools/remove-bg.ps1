param(
  [Parameter(Mandatory=$true)][string]$Src,
  [Parameter(Mandatory=$true)][string]$Dst
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class BgCleaner {
    static bool IsNearWhite(byte r, byte g, byte b, int minVal, int maxSpread) {
        int mx = Math.Max(r, Math.Max(g, b));
        int mn = Math.Min(r, Math.Min(g, b));
        return mn >= minVal && (mx - mn) <= maxSpread;
    }

    public static void Clean(string srcPath, string dstPath) {
        using (var bmp = new Bitmap(srcPath))
        using (var argb = new Bitmap(bmp.Width, bmp.Height, PixelFormat.Format32bppArgb)) {
            using (var g = Graphics.FromImage(argb)) {
                g.DrawImage(bmp, 0, 0, bmp.Width, bmp.Height);
            }
            int w = argb.Width, h = argb.Height;
            var rect = new Rectangle(0, 0, w, h);
            var bd = argb.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int stride = bd.Stride;
            byte[] buf = new byte[Math.Abs(stride) * h];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

            bool[] bg = new bool[w * h];
            var q = new Queue<int>();
            Action<int, int> seed = (x, y) => {
                int idx = y * w + x;
                if (bg[idx]) return;
                int off = y * stride + x * 4;
                if (IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 236, 22)) {
                    bg[idx] = true;
                    q.Enqueue(idx);
                }
            };
            for (int x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
            for (int y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }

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
                    if (IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 236, 22)) {
                        bg[nidx] = true;
                        q.Enqueue(nidx);
                    }
                }
            }

            // Clear enclosed pure-white gaps (between twin-tails & arms, legs, etc.) while keeping white clothing/eye catchlights safe.
            // Pure background pockets have very high uniform brightness (avg minRGB >= 250) and no shaded gradient.
            bool[] vis = new bool[w * h];
            var comp = new List<int>();
            for (int y = 1; y < h - 1; y++) {
                for (int x = 1; x < w - 1; x++) {
                    int start = y * w + x;
                    if (bg[start] || vis[start]) continue;
                    int off = y * stride + x * 4;
                    if (!IsNearWhite(buf[off + 2], buf[off + 1], buf[off], 248, 8)) continue;
                    comp.Clear();
                    vis[start] = true;
                    q.Enqueue(start);
                    while (q.Count > 0) {
                        int cur = q.Dequeue();
                        comp.Add(cur);
                        int cx = cur % w, cy = cur / w;
                        for (int k = 0; k < 4; k++) {
                            int nx = cx + dx4[k], ny = cy + dy4[k];
                            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                            int nidx = ny * w + nx;
                            if (bg[nidx] || vis[nidx]) continue;
                            int noff = ny * stride + nx * 4;
                            if (IsNearWhite(buf[noff + 2], buf[noff + 1], buf[noff], 248, 8)) {
                                vis[nidx] = true;
                                q.Enqueue(nidx);
                            }
                        }
                    }
                    if (comp.Count >= 180) {
                        foreach (int p in comp) bg[p] = true;
                    }
                }
            }

            // Clean anti-aliased edge fringe
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int idx = y * w + x;
                    int off = y * stride + x * 4;
                    if (bg[idx]) { buf[off + 3] = 0; continue; }
                    bool nearBg = false;
                    for (int ky = -1; ky <= 1 && !nearBg; ky++) {
                        for (int kx = -1; kx <= 1; kx++) {
                            int nx = x + kx, ny = y + ky;
                            if (nx >= 0 && nx < w && ny >= 0 && ny < h && bg[ny * w + nx]) { nearBg = true; break; }
                        }
                    }
                    if (nearBg) {
                        byte r = buf[off + 2], gr = buf[off + 1], b = buf[off];
                        int mn = Math.Min(r, Math.Min(gr, b)), mx = Math.Max(r, Math.Max(gr, b));
                        if (mn > 205 && (mx - mn) < 35) {
                            double a = Math.Max(0.0, Math.Min(1.0, (246.0 - mn) / 44.0));
                            buf[off + 3] = (byte)Math.Round(a * 255.0);
                            if (a > 0.08) {
                                buf[off + 2] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((r - 255.0 * (1.0 - a)) / a)));
                                buf[off + 1] = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((gr - 255.0 * (1.0 - a)) / a)));
                                buf[off]     = (byte)Math.Max(0, Math.Min(255, (int)Math.Round((b - 255.0 * (1.0 - a)) / a)));
                            }
                        }
                    }
                }
            }
            Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
            argb.UnlockBits(bd);
            argb.Save(dstPath, ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
$dir = Split-Path -Parent $Dst
if ($dir) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
[BgCleaner]::Clean((Resolve-Path $Src).Path, $Dst)
Write-Output "Saved transparent PNG: $Dst"
