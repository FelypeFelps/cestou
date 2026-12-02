USE cestou_p2;

SET @adicionar_categoria_produto = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE produtos ADD COLUMN categoria VARCHAR(20)',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'produtos'
        AND COLUMN_NAME = 'categoria'
);

PREPARE migrar_categoria_produto FROM @adicionar_categoria_produto;
EXECUTE migrar_categoria_produto;
DEALLOCATE PREPARE migrar_categoria_produto;
