var express = require("express");
var router = express.Router();

const {tarefasModel} = require("../models/tarefasModel");
const moment = require("moment");
moment.locale('pt-br');

const { body, validationResult } = require("express-validator");



router.get("/", async function (req, res) {
    res.locals.moment = moment;
    try {
        
        let paginaAtual = req.query.pagina == undefined ? 1 : parseInt(req.query.pagina);
        
        let qtdePagina = 5;
        
        let offset = (paginaAtual - 1) * qtdePagina;
        
        // Buscar total de registros para o paginador
        const totalRegistros = await tarefasModel.totRegistros();
        let totalPaginas = Math.ceil(totalRegistros / qtdePagina);

        let paginador = totalPaginas > 1 ? { "paginaAtual": paginaAtual, "totalPaginas": totalPaginas } : null;

        const linhas = await tarefasModel.findAll(offset, qtdePagina);
        res.render("pages/index", { 
            linhasTabela: linhas, 
            notificador: paginador,
            mensagem: req.query.msg // Para exibir mensagens de sucesso/erro
        });
    } catch (erro) {
        console.error("Erro ao listar tarefas:", erro);
        res.status(500).send("Ops! Ocorreu um erro ao carregar as tarefas. Por favor, tente novamente mais tarde.");
    }
});


router.get("/cadastro", (req, res)=>{
    res.locals.moment = moment;
    res.render("pages/cadastro",{tituloAba:"Cadastro de tarefa",tituloPagina:"Nova Tarefa",
        tarefa:{id_tarefa:0,nome_tarefa:"",prazo_tarefa:"",situacao_tarefa:1}
    });
});

router.get("/alterar", async (req, res)=>{
    res.locals.moment = moment;
    //recuperar o id da queryString
    const id = req.query.id;
    try{
        const tarefa = await tarefasModel.findById(id);

        res.render("pages/cadastro",{tituloAba:"Edição de tarefa",tituloPagina:"Alterar Tarefa",
            tarefa:tarefa[0]
        });
    }catch(erro){
        console.log(erro);
    }
});

router.post("/cadastro", [
    body("tarefa")
        .isLength({ min: 5, max: 45 }).withMessage("O nome da tarefa deve ter entre 5 e 45 caracteres"),
    body("prazo")
        .isDate().withMessage("Informe uma data válida para o prazo")
        .custom((value) => {
            let dataInformada = moment(value).startOf('day');
            let dataHoje = moment().startOf('day');
            if (dataInformada.isBefore(dataHoje)) {
                throw new Error("O prazo não pode ser uma data no passado");
            }
            return true;
        }),
    body("situacao")
        .isInt({ min: 0, max: 4 }).withMessage("Situação inválida")
], async (req, res) => {
    const erros = validationResult(req);
    
    const objJson = {
        id: req.body.id,
        nome: req.body.tarefa,
        prazo: req.body.prazo,
        situacao: req.body.situacao
    };

    if (!erros.isEmpty()) {
        res.locals.moment = moment;
        return res.render("pages/cadastro", {
            tituloAba: objJson.id == 0 ? "Cadastro de tarefa" : "Edição de tarefa",
            tituloPagina: objJson.id == 0 ? "Nova Tarefa" : "Alterar Tarefa",
            tarefa: {
                id_tarefa: objJson.id,
                nome_tarefa: objJson.nome,
                prazo_tarefa: objJson.prazo,
                situacao_tarefa: objJson.situacao
            },
            listaErros: erros.array()
        });
    }

    try {
        if (objJson.id == 0) {
            var result = await tarefasModel.create(objJson);
        } else {
            var result = await tarefasModel.update(objJson);
        }
        console.log(result);
        res.redirect("/");
    } catch (erro) {
        console.log(erro);
        res.status(500).send("Erro ao salvar tarefa");
    }
});


router.get("/teste-insert", async (req, res)=>{
    const dadosInsert =  {
            nome: "instalar o fortnite no Lab 1 Terreo",
            prazo:"2026-03-19"
            }
    try{
        const resultInsert = await tarefasModel.create(dadosInsert);
        res.send(resultInsert)    
    }catch(erro){
        console.log(erro);
    }

});



router.get("/excluir", async (req, res) => {
    const id = req.query.id;
    if (!id) {
        return res.redirect("/?msg=ID inválido");
    }
    try {
        const result = await tarefasModel.deleteLogico(id);
        console.log("Tarefa removida:", id);
        res.redirect("/?msg=Tarefa removida com sucesso!");
    } catch (erro) {
        console.error("Erro na exclusão lógica:", erro);
        res.redirect("/?msg=Não foi possível excluir a tarefa.");
    }
});

module.exports = router;