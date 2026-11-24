from __future__ import annotations

import os
from typing import Iterable, Optional

from langchain_openai import ChatOpenAI

SUPPORTED_PROVIDERS = {"openrouter", "openai", "gemini", "groq"}


def resolve_provider_type(provider_type: Optional[str] = None) -> str:
    value = (provider_type or "openrouter").strip().lower()
    if value not in SUPPORTED_PROVIDERS:
        raise ValueError(f"Unsupported inference provider: {value}")
    return value


def resolve_api_key(provider_type: str, api_key: Optional[str] = None) -> str:
    env_provider = provider_type if provider_type in SUPPORTED_PROVIDERS else "openrouter"
    return api_key or os.environ.get(f"{env_provider.upper()}_API_KEY", "")


def resolve_model_name(provider_type: str, preferred_model: Optional[str] = None) -> str:
    env_name = {
        "openrouter": "OPENROUTER_MODEL",
        "openai": "OPENAI_MODEL",
        "gemini": "GEMINI_MODEL",
        "groq": "GROQ_MODEL",
    }.get(provider_type, "OPENROUTER_MODEL")
    value = (preferred_model or os.environ.get(env_name, "")).strip()
    if not value:
        raise ValueError("Inference model is required.")
    return value


def parse_provider_order(provider_order: Optional[Iterable[str]]) -> list[str]:
    providers: list[str] = []
    for value in provider_order or []:
        cleaned = str(value).strip()
        if cleaned and cleaned not in providers:
            providers.append(cleaned)
    return providers


async def invoke_with_model_fallback(
    *,
    messages: Iterable,
    api_key: str,
    preferred_model: Optional[str] = None,
    provider_type: Optional[str] = None,
    provider_order: Optional[Iterable[str]] = None,
    strict_provider: bool = False,
    temperature: float = 0.2,
):
    resolved_provider = resolve_provider_type(provider_type)
    if not api_key:
        raise ValueError(f"{resolved_provider.title()} API key is required.")
    model_name = resolve_model_name(resolved_provider, preferred_model)
    providers = parse_provider_order(provider_order)

    llm_kwargs = {
        "model": model_name,
        "temperature": temperature,
        "max_tokens": max(1, int(os.environ.get("INFERENCE_MAX_TOKENS", "8192"))),
        "timeout": 90,
        "max_retries": 1,
        "openai_api_key": api_key,
    }

    if resolved_provider == "openrouter":
        llm_kwargs["openai_api_base"] = "https://openrouter.ai/api/v1"
    elif resolved_provider == "gemini":
        llm_kwargs["openai_api_base"] = "https://generativelanguage.googleapis.com/v1beta/openai/"
    elif resolved_provider == "groq":
        llm_kwargs["openai_api_base"] = "https://api.groq.com/openai/v1"
        llm_kwargs["max_tokens"] = min(llm_kwargs["max_tokens"], 2048)

    model_kwargs = {}
    if resolved_provider == "openrouter" and providers:
        provider_payload = {"only": providers} if strict_provider else {"order": providers}
        model_kwargs["provider"] = provider_payload
    if resolved_provider == "groq" and model_name.startswith("openai/gpt-oss-"):
        model_kwargs["reasoning_effort"] = "low"

    if model_kwargs:
        llm_kwargs["model_kwargs"] = model_kwargs

    llm = ChatOpenAI(**llm_kwargs)
    response = await llm.ainvoke(list(messages))
    if response.response_metadata.get("finish_reason") == "length":
        if resolved_provider == "groq":
            raise ValueError("Groq reached the output token limit. Try a shorter request or another model.")
        raise ValueError("The model response exceeded the output limit. Increase INFERENCE_MAX_TOKENS or choose another model.")
    return response
