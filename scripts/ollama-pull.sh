#!/bin/bash
# Script to pull required Ollama models for AgriFriend
# Runs automatically when the Ollama container starts

set -e

echo "🌾 AgriFriend: Pulling Ollama models..."

# Wait for Ollama server to be ready
until curl -s http://localhost:11434/api/tags > /dev/null 2>&1; do
  echo "⏳ Waiting for Ollama server to start..."
  sleep 2
done

echo "✅ Ollama server is ready. Pulling models..."

# Chat model
echo "📥 Pulling chat model: ${OLLAMA_CHAT_MODEL:-llama3.2}"
ollama pull "${OLLAMA_CHAT_MODEL:-llama3.2}"

# Embedding model
echo "📥 Pulling embedding model: ${OLLAMA_EMBED_MODEL:-znbang/bge:small-en-v1.5-q8_0}"
ollama pull "${OLLAMA_EMBED_MODEL:-znbang/bge:small-en-v1.5-q8_0}"

# Vision model
echo "📥 Pulling vision model: ${OLLAMA_VISION_MODEL:-llava}"
ollama pull "${OLLAMA_VISION_MODEL:-llava}"

echo "✅ All models pulled successfully!"
echo ""
echo "📋 Models available:"
ollama list
