"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Camera, RotateCcw, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { submitVerification } from "@/app/vendor/verification/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

const ID_TYPES = ["NIN", "Driver's licence", "International passport", "Voter's card"];

/** Shrinks a photo in the browser (max side, JPEG) so uploads stay small and fast. */
async function shrink(source: CanvasImageSource, w: number, h: number, maxSide: number): Promise<Blob> {
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read the photo"))), "image/jpeg", 0.85),
  );
}

async function shrinkFile(file: File, maxSide = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    return await shrink(bitmap, bitmap.width, bitmap.height, maxSide);
  } finally {
    bitmap.close();
  }
}

/** Live selfie from the front camera. Falls back to the phone's camera app if live video isn't available. */
function SelfieCapture({ onChange }: { onChange: (b: Blob | null) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<"idle" | "live" | "taken" | "unavailable">("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const fallbackId = useId();

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      setState("live");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setState("unavailable");
      toast.error("We couldn't open your camera. Allow camera access, or use the button below.");
    }
  }

  async function snap() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const blob = await shrink(v, v.videoWidth, v.videoHeight, 900);
    stop();
    setPreview(URL.createObjectURL(blob));
    setState("taken");
    onChange(blob);
  }

  function retake() {
    setPreview(null);
    onChange(null);
    void start();
  }

  return (
    <div className="grid gap-2">
      <Label>Live selfie</Label>
      <div className="relative grid aspect-[4/3] w-full max-w-sm place-items-center overflow-hidden rounded-xl border bg-muted">
        {state === "live" && (
          <video ref={videoRef} playsInline muted className="size-full -scale-x-100 object-cover" aria-label="Camera" />
        )}
        {state === "taken" && preview && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the captured photo
          <img src={preview} alt="Your selfie" className="size-full object-cover" />
        )}
        {(state === "idle" || state === "unavailable") && (
          <Camera className="size-10 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {state === "idle" && (
          <Button type="button" variant="outline" onClick={start}>
            <Camera data-icon="inline-start" /> Open camera
          </Button>
        )}
        {state === "live" && (
          <Button type="button" variant="pepper" onClick={snap}>
            <Camera data-icon="inline-start" /> Take selfie
          </Button>
        )}
        {state === "taken" && (
          <Button type="button" variant="outline" onClick={retake}>
            <RotateCcw data-icon="inline-start" /> Retake
          </Button>
        )}
        {state === "unavailable" && (
          <>
            <Button type="button" variant="outline" asChild>
              <label htmlFor={fallbackId} className="cursor-pointer">
                <Camera data-icon="inline-start" /> Take a selfie with your phone camera
              </label>
            </Button>
            <input
              id={fallbackId}
              type="file"
              accept="image/*"
              capture="user"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const blob = await shrinkFile(f, 900);
                setPreview(URL.createObjectURL(blob));
                setState("taken");
                onChange(blob);
              }}
            />
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Face the camera in good light, without sunglasses or a cap. This must be the person on the ID.
      </p>
    </div>
  );
}

export function VerificationForm() {
  const router = useRouter();
  const [selfie, setSelfie] = useState<Blob | null>(null);
  const [pending, start] = useTransition();
  const ids = { whatsapp: useId(), idType: useId(), idNumber: useId(), idImage: useId() };

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    start(async () => {
      if (!selfie) return void toast.error("Take a live selfie first.");
      const fd = new FormData(form);
      const idFile = fd.get("idImage");
      if (!(idFile instanceof File) || idFile.size === 0) return void toast.error("Add a photo of your ID.");
      try {
        fd.set("idImage", new File([await shrinkFile(idFile)], "id.jpg", { type: "image/jpeg" }));
      } catch {
        return void toast.error("That ID photo couldn't be read. Try a JPEG or PNG photo.");
      }
      fd.set("selfie", new File([selfie], "selfie.jpg", { type: "image/jpeg" }));
      const res = await submitVerification(null, fd);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "Sent");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 rounded-xl border bg-card p-5">
      <SelfieCapture onChange={setSelfie} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor={ids.whatsapp}>WhatsApp number</Label>
          <Input id={ids.whatsapp} name="whatsapp" inputMode="tel" placeholder="0803 123 4567" required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={ids.idType}>ID type</Label>
          <select
            id={ids.idType}
            name="idType"
            required
            defaultValue="NIN"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {ID_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={ids.idNumber}>ID number (NIN is 11 digits)</Label>
          <Input id={ids.idNumber} name="idNumber" autoComplete="off" required maxLength={30} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={ids.idImage}>Photo of your ID</Label>
          <Input id={ids.idImage} name="idImage" type="file" accept="image/jpeg,image/png,image/webp" required />
        </div>
      </div>
      <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        Only ChopNow admins can see these details. We use them to confirm who runs this restaurant and never show them
        to customers.
      </p>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? <Spinner /> : <Upload data-icon="inline-start" />}
        Send for review
      </Button>
    </form>
  );
}
