from fractions import Fraction
from io import BytesIO

import av
import numpy as np

MAX_AUDIO_SECONDS = 15
SAMPLE_RATE = 16_000
CODECS = {"opus", "vorbis", "aac", "pcm_s16le", "pcm_s24le", "pcm_s32le", "pcm_f32le", "pcm_u8"}


class AudioTooLong(ValueError):
    pass


def container_format(data: bytes) -> str:
    if data.startswith(b"\x1a\x45\xdf\xa3"):
        return "matroska"
    if data.startswith(b"OggS"):
        return "ogg"
    if data.startswith(b"RIFF") and data[8:12] == b"WAVE":
        return "wav"
    if data[4:8] == b"ftyp":
        return "mov"
    raise ValueError("Unsupported audio container")


def decode_audio(data: bytes) -> np.ndarray:
    chunks = []
    samples = 0
    duration = Fraction(0)
    resampler = av.AudioResampler(format="fltp", layout="mono", rate=SAMPLE_RATE)
    demuxer = container_format(data)
    options = {"enable_drefs": "0"} if demuxer == "mov" else {}
    with av.open(BytesIO(data), format=demuxer, options=options) as container:
        if len(container.streams) != 1 or len(container.streams.audio) != 1:
            raise ValueError("Expected one audio stream")
        stream = container.streams.audio[0]
        if stream.codec_context.name not in CODECS:
            raise ValueError("Unsupported audio codec")
        for frame in container.decode(stream):
            if not 8_000 <= frame.sample_rate <= 192_000 or len(frame.layout.channels) > 2:
                raise ValueError("Unsupported audio layout")
            duration += Fraction(frame.samples, frame.sample_rate)
            if duration > MAX_AUDIO_SECONDS:
                raise AudioTooLong
            frame.pts = None
            for converted in resampler.resample(frame):
                chunks.append(converted.to_ndarray().ravel())
                samples += converted.samples
        for converted in resampler.resample(None):
            if converted is not None:
                chunks.append(converted.to_ndarray().ravel())
                samples += converted.samples
    if samples > SAMPLE_RATE * MAX_AUDIO_SECONDS:
        raise AudioTooLong
    if not samples:
        raise ValueError("Empty decoded audio")
    audio = np.concatenate(chunks)
    if not np.isfinite(audio).all():
        raise ValueError("Invalid audio samples")
    return audio
