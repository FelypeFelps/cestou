
USE cestou_p2;

CREATE TABLE IF NOT EXISTS avaliacoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    nota TINYINT UNSIGNED NOT NULL,
    comentario VARCHAR(500),
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY avaliacao_pedido (pedido_id),

    CONSTRAINT avaliacao_nota CHECK (nota BETWEEN 1 AND 5),

    CONSTRAINT avaliacao_pedido_fk
        FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @adicionar_informacoes_loja = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE contas
            ADD COLUMN loja_horarios VARCHAR(500),
            ADD COLUMN loja_pagamentos VARCHAR(255),
            ADD COLUMN loja_aceita_retirada BOOLEAN,
            ADD COLUMN loja_aceita_entrega BOOLEAN',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'contas'
        AND COLUMN_NAME = 'loja_horarios'
);

PREPARE migrar_informacoes_loja FROM @adicionar_informacoes_loja;
EXECUTE migrar_informacoes_loja;
DEALLOCATE PREPARE migrar_informacoes_loja;
