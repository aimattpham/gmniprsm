variable "aws_region" {
  type        = string
  default     = "us-west-2"
  description = "Primary AWS deployment region"
}

variable "environment" {
  type        = string
  default     = "prod"
  description = "Deployment environment (staging | prod)"
}

variable "container_image" {
  type        = string
  description = "ECR or GHCR image URI for GMNI PRSM backend"
}

variable "desired_count" {
  type        = number
  default     = 2
  description = "Minimum ECS Fargate replicas behind ALB"
}

variable "vllm_base_url" {
  type        = string
  default     = ""
  description = "Optional self-hosted vLLM OpenAI-compatible GPU endpoint"
}
