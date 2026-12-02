USE cestou_p2;

SET @adicionar_estoque = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE produtos
            ADD COLUMN estoque INT UNSIGNED,
            ADD COLUMN preco_atualizado_em DATETIME(3)',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produtos' AND COLUMN_NAME = 'estoque'
);
PREPARE migrar_estoque FROM @adicionar_estoque;
EXECUTE migrar_estoque;
DEALLOCATE PREPARE migrar_estoque;

SET @adicionar_localizacao = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE contas
            ADD COLUMN loja_latitude DECIMAL(9,6),
            ADD COLUMN loja_longitude DECIMAL(9,6),
            ADD CONSTRAINT contas_coordenadas CHECK (
                (loja_latitude IS NULL AND loja_longitude IS NULL)
                OR (loja_latitude IS NOT NULL AND loja_longitude IS NOT NULL
                    AND loja_latitude BETWEEN -90 AND 90 AND loja_longitude BETWEEN -180 AND 180)
            )',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contas' AND COLUMN_NAME = 'loja_latitude'
);
PREPARE migrar_localizacao FROM @adicionar_localizacao;
EXECUTE migrar_localizacao;
DEALLOCATE PREPARE migrar_localizacao;

SET @adicionar_reservas = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE pedido_itens
            ADD COLUMN produto_id INT,
            ADD COLUMN estoque_reservado BOOLEAN NOT NULL DEFAULT FALSE,
            ADD CONSTRAINT pedido_item_produto_fk FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE SET NULL',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pedido_itens' AND COLUMN_NAME = 'produto_id'
);
PREPARE migrar_reservas FROM @adicionar_reservas;
EXECUTE migrar_reservas;
DEALLOCATE PREPARE migrar_reservas;
