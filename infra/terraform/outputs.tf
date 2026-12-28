output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "task_definition_arn" {
  value = aws_ecs_task_definition.backend.arn
}

output "secrets_manager_arn" {
  value = aws_secretsmanager_secret.llm_keys.arn
}
