USE cestou_p2;

CREATE TABLE IF NOT EXISTS lista_itens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    conta_id INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    marca VARCHAR(100) NOT NULL,
    embalagem VARCHAR(50) NOT NULL,
    quantidade SMALLINT UNSIGNED NOT NULL,
    UNIQUE KEY lista_produto (conta_id, nome, marca, embalagem),
    CONSTRAINT lista_quantidade CHECK (quantidade BETWEEN 1 AND 999),
    CONSTRAINT lista_conta_fk FOREIGN KEY (conta_id) REFERENCES contas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT NOT NULL,
    loja_id INT NOT NULL,
    recebimento ENUM('retirada', 'entrega') NOT NULL,
    endereco_entrega VARCHAR(255),
    status ENUM('recebido', 'preparando', 'pronto_retirada', 'em_entrega', 'concluido', 'cancelado')
        NOT NULL DEFAULT 'recebido',
    total DECIMAL(16, 2) NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pedido_cliente_fk FOREIGN KEY (cliente_id) REFERENCES contas(id),
    CONSTRAINT pedido_loja_fk FOREIGN KEY (loja_id) REFERENCES contas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pedido_itens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id INT NOT NULL,
    nome VARCHAR(150) NOT NULL,
    marca VARCHAR(100) NOT NULL,
    embalagem VARCHAR(50) NOT NULL,
    quantidade SMALLINT UNSIGNED NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    CONSTRAINT pedido_item_fk FOREIGN KEY (pedido_id) REFERENCES pedidos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
